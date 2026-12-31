import { useState, useCallback, useEffect, useRef } from "react"

interface Props {
  text: string
  lang?: string
  label?: string
  audioId?: string
  kind?: "word" | "sentence"
}

// The native Capacitor shell may serve bundled assets from https://localhost,
// where relative /api/* paths would resolve to the local asset server instead
// of the Worker that holds the audio clips.
const API_BASE =
  typeof location !== "undefined" && location.hostname === "localhost"
    ? "https://sabisalone.lollehvambaa.workers.dev"
    : ""

const VOICE_LANG_MAP: Record<string, string[]> = {
  mende: ["men-SL", "men"],
  temne: ["tem-SL", "tem"],
  krio: ["en-SL", "en-GB", "en-US", "en"],
  fullah: ["ff-SN", "ff", "ful"],
  limba: ["lia-SL", "lia"],
  kono: ["kno-SL", "kno"],
  kissi: ["kss-SL", "kss", "kqs"],
  kuranko: ["knk-SL", "knk"],
  mandingo: ["mnk-GM", "mnk", "man"],
}

function isMaleVoice(v: SpeechSynthesisVoice): boolean {
  const name = v.name.toLowerCase()
  // Word boundaries prevent "female" from matching "male".
  if (/\bfemale\b/.test(name)) return false
  if (/\bmale\b/.test(name)) return true
  const maleNames = /\b(david|mark|george|james|john|daniel|robert|michael|paul|peter|alex|sam|kangkang|lihua|wang)\b/
  const femaleNames = /\b(zira|hazel|susan|kate|anna|lisa|maria|sarah|emma|olivia|sophia|julia|nancy|mia|ella)\b/
  if (maleNames.test(name)) return true
  if (femaleNames.test(name)) return false
  return false
}

function pickVoice(voices: SpeechSynthesisVoice[], locales: string[]): SpeechSynthesisVoice | null {
  // Only ever choose a voice that speaks the requested language; a voice for
  // another language can make speechSynthesis silent or garbled.
  for (const locale of locales) {
    const matches = voices.filter((v) => v.lang.toLowerCase() === locale.toLowerCase())
    const match = matches.find(isMaleVoice) || matches[0]
    if (match) return match
  }
  for (const locale of locales) {
    const prefix = locale.split("-")[0].toLowerCase()
    const matches = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix))
    const match = matches.find(isMaleVoice) || matches[0]
    if (match) return match
  }
  return null
}

export default function SpeakButton({ text, lang, label, audioId, kind }: Props) {
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const runRef = useRef(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const timerRef = useRef<number | null>(null)
  const startTimerRef = useRef<number | null>(null)
  const speakTimeoutRef = useRef<number | null>(null)

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ""
      audioRef.current = null
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!("speechSynthesis" in window)) return
    const loadVoices = () => {
      // Reading getVoices() also triggers Chrome to populate the voice list.
      window.speechSynthesis.getVoices()
    }
    loadVoices()
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices)
    return () => {
      runRef.current++
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices)
      window.speechSynthesis.cancel()
      stopAudio()
      for (const t of [timerRef.current, startTimerRef.current, speakTimeoutRef.current]) {
        if (t) clearTimeout(t)
      }
    }
  }, [stopAudio])

  const speakWithBrowser = useCallback((
    speakText: string,
    voice: SpeechSynthesisVoice | null,
    locales: string[] | undefined,
    run: number,
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      const synth = window.speechSynthesis
      synth.cancel()
      try { synth.resume() } catch { /* ignore browsers without resume */ }
      if (speakTimeoutRef.current) clearTimeout(speakTimeoutRef.current)

      // Chrome can drop a speak() call issued immediately after cancel().
      speakTimeoutRef.current = window.setTimeout(() => {
        if (runRef.current !== run) return resolve(false)
        const utterance = new SpeechSynthesisUtterance(speakText)
        if (locales) utterance.lang = locales[0]
        if (voice) utterance.voice = voice
        utterance.rate = 0.7
        utterance.pitch = 0.9
        utterance.volume = 1

        let started = false
        let settled = false
        const finish = (ok: boolean) => {
          if (settled) return
          settled = true
          for (const t of [timerRef.current, startTimerRef.current]) {
            if (t) clearTimeout(t)
          }
          resolve(ok)
        }
        utterance.onstart = () => {
          started = true
          if (startTimerRef.current) clearTimeout(startTimerRef.current)
        }
        utterance.onend = () => finish(true)
        utterance.onerror = (e) => {
          if (e.error === "interrupted" || e.error === "canceled") return
          finish(false)
        }
        // If the browser silently refuses to start, fall back to local TTS.
        startTimerRef.current = window.setTimeout(() => {
          if (!started) {
            synth.cancel()
            finish(false)
          }
        }, 1500)
        // Guard against browsers that never fire onend/onerror.
        timerRef.current = window.setTimeout(
          () => finish(started),
          Math.max(5000, speakText.length * 500)
        )
        synth.speak(utterance)
      }, 40)
    })
  }, [])

  const playAudioBlob = useCallback(async (blob: Blob, run: number, unlocked?: HTMLAudioElement | null): Promise<boolean> => {
    try {
      if (runRef.current !== run) return false
      const audioBlob = blob.type ? blob : new Blob([blob], { type: "audio/wav" })
      const url = URL.createObjectURL(audioBlob)
      const audio = unlocked || new Audio()
      audio.preload = "auto"
      audio.src = url
      audioRef.current = audio
      urlRef.current = url
      await new Promise<void>((resolve, reject) => {
        let done = false
        let timer = window.setTimeout(() => finish(), 15000)
        const finish = () => { if (done) return; done = true; clearTimeout(timer); resolve() }
        const fail = (err: unknown) => { if (done) return; done = true; clearTimeout(timer); reject(err) }
        audio.onended = finish
        audio.onpause = () => { if (audio.ended || (audio.currentTime > 0 && audio.currentTime >= (audio.duration || 0) - 0.1)) finish() }
        audio.onerror = () => fail(new Error("audio-error"))
        audio.onloadedmetadata = () => {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            clearTimeout(timer)
            timer = window.setTimeout(finish, Math.ceil(audio.duration * 1000) + 1500)
          }
        }
        audio.play().catch(fail)
      })
      return true
    } catch {
      return false
    } finally {
      stopAudio()
    }
  }, [stopAudio])

  const playOverride = useCallback(async (run: number, unlocked?: HTMLAudioElement | null): Promise<boolean | "none"> => {
    if (!audioId || !lang || !kind) return "none"
    try {
      const params = new URLSearchParams({ lang, id: audioId, kind })
      const res = await fetch(`${API_BASE}/api/audio/resolve?${params}`)
      if (res.status === 404) return "none"
      if (!res.ok) return false
      if (!(res.headers.get("content-type") || "").toLowerCase().startsWith("audio/")) return "none"
      if (runRef.current !== run) return false
      return await playAudioBlob(await res.blob(), run, unlocked)
    } catch {
      return "none"
    }
  }, [audioId, kind, lang, playAudioBlob])

  const playFallback = useCallback(async (speakText: string, run: number, unlocked?: HTMLAudioElement | null): Promise<boolean> => {
    try {
      const params = new URLSearchParams({ text: speakText, lang: lang || "" })
      const res = await fetch(`${API_BASE}/api/tts?${params}`)
      if (!res.ok) return false
      if (!(res.headers.get("content-type") || "").toLowerCase().startsWith("audio/")) return false
      if (runRef.current !== run) return false
      return await playAudioBlob(await res.blob(), run, unlocked)
    } catch {
      return false
    }
  }, [lang, playAudioBlob])

  const speak = useCallback(async () => {
    const run = ++runRef.current
    stopAudio()
    setError(null)
    setSpeaking(true)

    // Unlock an Audio element during the user gesture so local /api/tts
    // fallback playback is allowed after async fetches.
    const unlocked = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=")
    unlocked.preload = "auto"
    unlocked.play().catch(() => { /* ignore; fallback may still work in permissive browsers */ })

    // Krio uses ɛ and ɔ in its standard orthography; map them to e and o
    // so English-based voices pronounce the words clearly.
    const speakText = lang === "krio"
      ? text.replace(/[ɛè]/g, "e").replace(/[ɔò]/g, "o")
      : text
    const locales = lang ? VOICE_LANG_MAP[lang] || [lang] : undefined
    const hasSpeech = "speechSynthesis" in window
    const voice = locales && hasSpeech ? pickVoice(window.speechSynthesis.getVoices(), locales) : null

    let ok = false
    const override = await playOverride(run, unlocked)
    if (runRef.current !== run) return
    if (override === true) {
      ok = true
    } else {
      // No curated recording, or the browser couldn't decode it (e.g. WebM/Opus
      // on Safari): still try browser speech and the pre-generated TTS clip.
      if (hasSpeech && (voice || !locales)) {
        ok = await speakWithBrowser(speakText, voice, locales, run)
      }
      if (runRef.current !== run) {
        unlocked.pause()
        unlocked.src = ""
        return
      }
      if (!ok) {
        ok = await playFallback(speakText, run, unlocked)
      } else {
        unlocked.pause()
        unlocked.src = ""
      }
    }
    if (runRef.current !== run) return
    setSpeaking(false)
    if (!ok) setError("Audio unavailable")
  }, [text, lang, stopAudio, speakWithBrowser, playFallback, playOverride])

  // Keep button visible: browser speechSynthesis or the local /api/tts fallback may work.

  return (
    <button
      onClick={speak}
      disabled={speaking}
      className="inline-flex items-center gap-1 rounded-lg bg-st-green/10 px-2.5 py-1.5 text-[11px] font-semibold text-st-green transition hover:bg-st-green hover:text-st-cream disabled:opacity-50"
      title={error || "Listen to pronunciation"}
    >
      {speaking ? (
        <svg className="h-4 w-4 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M12 6v12m-8.485-1.657a8 8 0 010-11.314" />
        </svg>
      ) : (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m-2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
        </svg>
      )}
      {label || (speaking ? "Playing..." : error ? "No voice" : "Listen")}
    </button>
  )
}
