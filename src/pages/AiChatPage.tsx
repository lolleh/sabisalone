import { useCallback, useEffect, useRef, useState } from "react"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SabiAiLogo } from "@/components/Illustrations"
import { fetchAiSpeech, speakWithBrowser, streamAiChat, transcribeAudio, unlockAudio } from "@/lib/ai-client"
import type { AiChatMessage } from "@/lib/ai-shared"

type ChatMessage = AiChatMessage & { id: string }

const STORAGE_KEY = "sabisalone-ai-chat-v1"
const VOICE_KEY = "sabisalone-ai-voice-v1"
const LANG_KEY = "sabisalone-ai-language-v1"
const MAX_STORED = 60

const SUGGESTIONS = [
  "How do I say 'good morning' in Mende?",
  "Teach me a Krio greeting",
  "Tell me about Sierra Leone culture",
]

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: {
    resultIndex: number
    results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>
  }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-MAX_STORED)
      .map((m, i) => ({ role: m.role, content: m.content, id: `saved-${i}` }))
  } catch {
    return []
  }
}

export default function AiChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages)
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [voiceEnabled, setVoiceEnabled] = useState(() => localStorage.getItem(VOICE_KEY) !== "off")
  const [chatLang, setChatLang] = useState(() => localStorage.getItem(LANG_KEY) || "auto")
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const [listening, setListening] = useState(false)
  const [recording, setRecording] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const sendRef = useRef<(text?: string) => void>(() => {})

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_STORED).map(({ role, content }) => ({ role, content }))))
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

  useEffect(() => {
    localStorage.setItem(VOICE_KEY, voiceEnabled ? "on" : "off")
  }, [voiceEnabled])

  useEffect(() => {
    localStorage.setItem(LANG_KEY, chatLang)
  }, [chatLang])

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const onResize = () => {
      requestAnimationFrame(() => {
        inputRef.current?.scrollIntoView({ block: "nearest" })
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      })
    }
    vv.addEventListener("resize", onResize)
    return () => vv.removeEventListener("resize", onResize)
  }, [])

  const stopSpeech = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ""
      audioRef.current = null
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    setSpeakingId(null)
  }, [])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      recognitionRef.current?.abort()
      recorderRef.current?.stop()
      stopSpeech()
    }
  }, [stopSpeech])

  const playReply = useCallback(async (id: string, text: string) => {
    stopSpeech()
    setSpeakingId(id)
    try {
      const blob = await fetchAiSpeech(text)
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audioRef.current = audio
      urlRef.current = url
      await new Promise<void>((resolve) => {
        const finish = () => resolve()
        audio.onended = finish
        audio.onerror = finish
        audio.play().catch(finish)
      })
    } catch {
      if ("speechSynthesis" in window) await speakWithBrowser(text)
    } finally {
      stopSpeech()
    }
  }, [stopSpeech])

  const send = useCallback(async (override?: string) => {
    const text = (override ?? input).trim()
    if (!text || sending) return
    unlockAudio()
    stopSpeech()
    setError(null)
    setInput("")
    setSending(true)

    const userMsg: ChatMessage = { role: "user", content: text, id: `u-${Date.now()}` }
    const aiId = `a-${Date.now()}`
    const history = messages.slice(-20).map(({ role, content }) => ({ role, content }))
    setMessages([...messages, userMsg, { role: "assistant", content: "", id: aiId }])

    const controller = new AbortController()
    abortRef.current = controller
    let reply = ""
    try {
      await streamAiChat({
        message: text,
        history,
        language: chatLang,
        signal: controller.signal,
        onDelta: (delta) => {
          reply += delta
          setMessages((prev) => prev.map((m) => m.id === aiId ? { ...m, content: reply } : m))
        },
      })
      if (!reply.trim()) throw new Error("Sabi AI did not reply. Please try again.")
      if (voiceEnabled) void playReply(aiId, reply.trim())
    } catch (err) {
      if (controller.signal.aborted) return
      setMessages((prev) => prev.filter((m) => m.id !== aiId))
      setInput(text)
      setError(err instanceof Error ? err.message : "Could not reach Sabi AI.")
    } finally {
      setSending(false)
      abortRef.current = null
    }
  }, [input, sending, messages, chatLang, voiceEnabled, stopSpeech, playReply])

  sendRef.current = (text) => void send(text)

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setListening(false)
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop()
    setRecording(false)
  }, [])

  const startListening = useCallback(async () => {
    stopSpeech()
    setError(null)
    const Ctor = getSpeechRecognition()
    if (Ctor) {
      try {
        const recognition = new Ctor()
        recognition.lang = chatLang === "krio" ? "en-GB" : "en-US"
        recognition.continuous = false
        recognition.interimResults = true
        let finalText = ""
        recognition.onresult = (event) => {
          let interim = ""
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i]
            if (result.isFinal) finalText += result[0].transcript
            else interim += result[0].transcript
          }
          setInput((finalText + interim).trim())
        }
        recognition.onerror = (event) => {
          if (event.error !== "aborted" && event.error !== "no-speech") {
            setError("Microphone access failed. Check your browser permissions.")
          }
        }
        recognition.onend = () => {
          recognitionRef.current = null
          setListening(false)
          if (finalText.trim()) inputRef.current?.focus()
        }
        recognitionRef.current = recognition
        setListening(true)
        recognition.start()
        return
      } catch {
        // Fall through to server transcription.
      }
    }

    // Hybrid fallback: record audio and transcribe it with Workers AI Whisper.
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice input is not supported in this browser. You can type your message instead.")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data) }
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" })
        if (!blob.size) return
        try {
          const transcript = await transcribeAudio(blob, chatLang)
          if (transcript) {
            setInput(transcript)
            inputRef.current?.focus()
          } else {
            setError("Could not hear anything. Please try again.")
          }
        } catch {
          setError("Transcription is unavailable. You can type your message instead.")
        }
      }
      recorderRef.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      setError("Microphone access failed. Check your browser permissions.")
    }
  }, [chatLang, stopSpeech])

  const clearChat = () => {
    stopListening()
    stopSpeech()
    setMessages([])
    setError(null)
  }

  const isBusy = listening || recording
  const canSend = Boolean(input.trim()) && !sending

  return (
    <div className="flex h-full min-h-full flex-col bg-st-cream">
      <ScreenHeader
        title="Sabi AI"
        subtitle="Your Sierra Leone tutor"
        right={
          <>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setVoiceEnabled((v) => !v)}
              aria-label={voiceEnabled ? "Mute AI voice" : "Enable AI voice"}
              title={voiceEnabled ? "AI voice on" : "AI voice off"}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {voiceEnabled ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 9l4 6m0-6l-4 6" />
                )}
              </svg>
            </button>
            <button type="button" className="icon-btn" onClick={clearChat} aria-label="Clear chat" title="Clear chat">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </>
        }
      />

      <div className="flex shrink-0 items-center gap-2 border-b border-st-green/10 bg-[#FFFDF8] px-3 py-1.5">
        <span className="text-[10px] font-bold text-st-muted">Reply in</span>
        {(["auto", "en", "krio"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setChatLang(l)}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
              chatLang === l ? "bg-st-green text-st-cream" : "bg-st-green/10 text-st-green"
            }`}
          >
            {l === "auto" ? "Auto" : l === "en" ? "English" : "Krio"}
          </button>
        ))}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-2 text-center">
            <SabiAiLogo className="h-16 w-16 drop-shadow-md" />
            <h2 className="mt-3 text-[17px] font-extrabold text-st-green">Kushɛ! I&apos;m Sabi AI</h2>
            <p className="mt-1 max-w-[260px] text-[11px] leading-relaxed text-st-muted">
              Ask me about Sierra Leone languages, phrases, traditions, or food. Type a message or tap the mic to speak.
            </p>
            <div className="mt-4 flex w-full max-w-[290px] flex-col gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendRef.current(s)}
                  className="rounded-xl border border-st-green/15 bg-white px-3 py-2 text-left text-[11px] font-semibold text-st-green shadow-sm transition hover:bg-st-green/5"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[12px] leading-relaxed shadow-sm ${
                    m.role === "user"
                      ? "rounded-br-sm bg-st-green text-st-cream"
                      : "rounded-bl-sm border border-st-green/10 bg-white text-st-ink"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content || (sending ? "Thinking..." : "")}</p>
                  {m.role === "assistant" && m.content && (
                    <button
                      type="button"
                      onClick={() => speakingId === m.id ? stopSpeech() : void playReply(m.id, m.content)}
                      className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-st-green/10 px-2 py-1 text-[10px] font-bold text-st-green hover:bg-st-green/20"
                      aria-label={speakingId === m.id ? "Stop speaking" : "Listen to reply"}
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                      {speakingId === m.id ? "Stop" : "Listen"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mx-3 mb-1 rounded-lg bg-[#B62B1F]/10 px-3 py-1.5 text-[10px] font-semibold text-[#B62B1F]">
          {error}
        </div>
      )}

      <div className="shrink-0 border-t border-st-green/10 bg-[#FFFDF8] px-3 pb-2 pt-2">
        {isBusy && (
          <p className="mb-1.5 text-center text-[10px] font-bold text-[#B62B1F]">
            {listening ? "Listening... tap the mic to stop" : "Recording... tap the mic to transcribe"}
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => {
              setTimeout(() => {
                inputRef.current?.scrollIntoView({ block: "nearest" })
                if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
              }, 250)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                if (canSend) send()
              }
            }}
            placeholder="Ask about language or culture..."
            className="max-h-24 min-h-[38px] flex-1 resize-none rounded-xl border border-st-green/15 bg-white px-3 py-2 text-[12px] text-st-ink outline-none focus:border-st-green"
          />
          <button
            type="button"
            onClick={isBusy ? stopListening : () => void startListening()}
            className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl transition ${
              isBusy ? "animate-pulse bg-[#B62B1F] text-white" : "bg-st-gold text-st-green hover:bg-[#F6B628]"
            }`}
            aria-label={isBusy ? "Stop listening" : "Speak to Sabi AI"}
            title={isBusy ? "Stop listening" : "Speak to Sabi AI"}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v4m-4 0h8" />
            </svg>
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={() => send()}
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-st-green text-st-cream transition hover:bg-[#015327] disabled:opacity-40"
            aria-label="Send message"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
