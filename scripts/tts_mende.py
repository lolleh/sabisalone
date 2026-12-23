#!/usr/bin/env python3
"""Local Mende (men) TTS service using Meta's MMS VITS checkpoint.

Model: facebook/mms-tts-men (CC-BY-NC-4.0, non-commercial use with attribution).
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

MODEL_ID = "facebook/mms-tts-men"
LOCAL_MODEL = os.path.join(ROOT, ".tts-cache", "mms-tts-men")
PORT = int(os.environ.get("MMS_TTS_PORT", "5175"))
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
    # Normalize the older phrasebook spellings to standard Mende orthography.
    text = text.replace("כ", "ɔ").replace("ε", "ɛ")
    text = re.sub(r"[\x00-\x1f\x7f]", " ", text).strip().lower()[:MAX_TEXT_LENGTH]
    if not text:
        raise ValueError("empty text")

    with _lock:
        model, tokenizer = load_model()
        inputs = tokenizer(text, return_tensors="pt")
        torch.manual_seed(0)
        with torch.no_grad():
            output = model(**inputs)
        audio = output.waveform[0].float().cpu().numpy()
        rate = _model.config.sampling_rate

    peak = float(np.max(np.abs(audio))) if audio.size else 0.0
    if peak > 1e-6:
        audio = audio * (0.9 / peak)
    pcm = np.clip(audio * 32767, -32768, 32767).astype("<i2").tobytes()

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(pcm)
    return buf.getvalue()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"ok":true,"model":"facebook/mms-tts-men"}')
            return
        if parsed.path != "/synthesize":
            self.send_error(404)
            return
        text = (parse_qs(parsed.query).get("text") or [""])[0]
        try:
            audio = synthesize(text)
        except Exception as exc:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(('{"error":"%s"}' % str(exc).replace('"', "'")).encode())
            return
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(audio)))
        self.end_headers()
        self.wfile.write(audio)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Mende TTS service listening on 127.0.0.1:{PORT}", flush=True)
    server.serve_forever()
