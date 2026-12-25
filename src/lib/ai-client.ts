import { normalizeKrioForSpeech, type AiChatMessage } from "./ai-shared"

export async function streamAiChat(opts: {
  message: string
  history: AiChatMessage[]
  language: string
  signal?: AbortSignal
  onDelta: (delta: string) => void
}): Promise<string> {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: opts.message,
      history: opts.history,
      language: opts.language === "auto" ? undefined : opts.language,
    }),
    signal: opts.signal,
  })
  if (!res.ok) {
    let message = "Sabi AI is unavailable right now."
    try {
      const data = await res.json()
      if (typeof data?.message === "string") message = data.message
    } catch { /* keep default */ }
    throw new Error(message)
  }
  if (!res.body) throw new Error("Sabi AI returned an empty response.")

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ""
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    const text = decoder.decode(value, { stream: true })
    if (text) {
      full += text
      opts.onDelta(text)
    }
  }
  const tail = decoder.decode()
  if (tail) {
    full += tail
    opts.onDelta(tail)
  }
  return full.trim()
}

export async function transcribeAudio(blob: Blob, language: string): Promise<string> {
  const form = new FormData()
  form.append("audio", blob, "speech.webm")
  if (language !== "auto") form.append("language", language)
  const res = await fetch("/api/ai/transcribe", { method: "POST", body: form })
  if (!res.ok) throw new Error("Could not transcribe that recording.")
  const data = await res.json()
  return typeof data?.text === "string" ? data.text.trim() : ""
}

export async function fetchAiSpeech(text: string): Promise<Blob> {
  const res = await fetch("/api/ai/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error("Voice unavailable")
  return res.blob()
}

export function speakWithBrowser(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve(false)
    const synth = window.speechSynthesis
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(normalizeKrioForSpeech(text))
    const voices = synth.getVoices()
    const preferred = voices.find((v) => /^en-(GB|US|SL)/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang))
    if (preferred) utterance.voice = preferred
    utterance.lang = preferred?.lang || "en-GB"
    utterance.rate = 0.92
    utterance.pitch = 1
    let settled = false
    const finish = (ok: boolean) => { if (!settled) { settled = true; resolve(ok) } }
    utterance.onend = () => finish(true)
    utterance.onerror = () => finish(false)
    window.setTimeout(() => finish(false), Math.max(6000, text.length * 90))
    try { synth.speak(utterance) } catch { finish(false) }
  })
}

/** Unlock audio playback during a user gesture so later async playback works. */
export function unlockAudio(): void {
  const silent = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=")
  silent.preload = "auto"
  silent.play().catch(() => {})
}
