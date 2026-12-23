#!/usr/bin/env python3
"""Local Temne (tem) TTS service using Meta's MMS VITS checkpoint.

Model: facebook/mms-tts-tem (CC-BY-NC-4.0, non-commercial use with attribution).
Runs on CPU; loads the model lazily on the first synthesis request.
"""

import io
import os
import re
import sys
import threading
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCAL_LIBS = os.path.join(ROOT, ".tts-pylibs")
if os.path.isdir(LOCAL_LIBS) and LOCAL_LIBS not in sys.path:
    sys.path.insert(0, LOCAL_LIBS)
os.environ.setdefault("HF_HOME", os.path.join(ROOT, ".tts-cache"))
os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import numpy as np
import torch
from transformers import AutoTokenizer, VitsModel

MODEL_ID = "facebook/mms-tts-tem"
LOCAL_MODEL = os.path.join(ROOT, ".tts-cache", "mms-tts-tem")
PORT = int(os.environ.get("MMS_TTS_TEM_PORT", "5177"))
MAX_TEXT_LENGTH = 300

_lock = threading.Lock()
_model = None
_tokenizer = None
_sample_rate = 16000


def load_model():
    global _model, _tokenizer, _sample_rate
    if _model is None:
        source = LOCAL_MODEL if os.path.isfile(os.path.join(LOCAL_MODEL, "model.safetensors")) else MODEL_ID
        print(f"Loading {source}...", flush=True)
        _tokenizer = AutoTokenizer.from_pretrained(source)
        _model = VitsModel.from_pretrained(source)
        _model.eval()
        _sample_rate = _model.config.sampling_rate
        print(f"Loaded {source} ({_sample_rate} Hz)", flush=True)
    return _model, _tokenizer


def synthesize(text: str) -> bytes:
    text = re.sub(r"[\x00-\x1f\x7f]", " ", text).strip().lower()[:MAX_TEXT_LENGTH]
    if not text:
        raise ValueError("empty text")

    with _lock:
        model, tokenizer = load_model()
        inputs = tokenizer(text, return_tensors="pt")
        with torch.no_grad():
            waveform = model(**inputs).waveform[0].cpu().numpy()

    # Normalize and convert to 16-bit PCM WAV.
    peak = float(np.max(np.abs(waveform))) or 1.0
    pcm = (waveform / peak * 32767).astype(np.int16)

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(_sample_rate)
        wf.writeframes(pcm.tobytes())
    return buf.getvalue()


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/health":
            self._send(200, b"ok", "text/plain; charset=utf-8")
            return
        if url.path != "/synthesize":
            self._send(404, b"not found", "text/plain; charset=utf-8")
            return

        text = (parse_qs(url.query).get("text") or [""])[0].strip()
        if not text:
            self._send(400, b"missing text", "text/plain; charset=utf-8")
            return
        if len(text) > MAX_TEXT_LENGTH:
            text = text[:MAX_TEXT_LENGTH]

        try:
            audio = synthesize(text)
            self._send(200, audio, "audio/wav")
        except Exception as exc:
            print(f"TTS error: {exc}", file=sys.stderr, flush=True)
            self._send(500, b"tts error", "text/plain; charset=utf-8")

    def _send(self, status: int, body: bytes, content_type: str):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "public, max-age=86400")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Temne TTS service listening on http://127.0.0.1:{PORT}", flush=True)
    server.serve_forever()
