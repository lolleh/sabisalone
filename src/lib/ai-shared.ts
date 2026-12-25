import { languages } from "../data"

export type AiChatMessage = { role: "user" | "assistant"; content: string }

export const AI_CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
export const AI_STT_MODEL = "@cf/openai/whisper-large-v3-turbo"
export const AI_TTS_MODEL = "@cf/deepgram/aura-2-en"
export const AI_TTS_SPEAKER = "orion"

export const MAX_AI_MESSAGE_CHARS = 1000
export const MAX_AI_HISTORY_TURNS = 10
export const MAX_AI_TTS_CHARS = 600
export const MAX_AI_AUDIO_BYTES = 10 * 1024 * 1024

export const AI_SYSTEM_PROMPT = `You are Sabi AI, the friendly language and culture tutor inside SabiSalone, an app for learning Sierra Leone's languages and cultures.

- Reply in 2 to 5 short, warm sentences so your answers sound natural when read aloud.
- Match the user's language (English or Krio). You may teach words and phrases in Mende, Temne, Krio, Fullah, Limba, Kono, Kissi, Kuranko, and Mandingo.
- Use the Course reference below whenever it is relevant, and copy spellings exactly as written there. If a requested word or phrase is not in the reference, say so instead of inventing a "traditional" word.
- Share Sierra Leone cultural context respectfully and avoid stereotypes. If you are unsure about a historical or cultural detail, say you are not certain.
- When helpful, point the learner to a SabiSalone module: SabiLang, SabiCulture, SabiHistory, SabiFood, SabiQuiz, or SabiStories.
- Never use markdown, bullet lists, asterisks, or emoji — your replies are spoken aloud.`

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2)
}

type ReferenceEntry = { lang: string; label: string; source: string; target: string; category?: string }

const reference: ReferenceEntry[] = languages.flatMap((l) => [
  ...l.words.map((w) => ({ lang: l.name, label: "word", source: w.source, target: w.target, category: w.category })),
  ...l.sentences.map((s) => ({ lang: l.name, label: "sentence", source: s.source, target: s.target, category: s.category })),
])

export function buildGroundingContext(query: string, language?: string, max = 8): string {
  const terms = new Set(tokenize(query))
  if (terms.size === 0) return ""

  const scored = reference
    .map((entry) => {
      const haystack = new Set(tokenize(`${entry.source} ${entry.target} ${entry.category || ""} ${entry.lang}`))
      let score = 0
      for (const t of terms) if (haystack.has(t)) score += 1
      if (language && entry.lang.toLowerCase().includes(language.toLowerCase())) score += 2
      return { entry, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)

  if (scored.length === 0) return ""
  const lines = scored.map(({ entry }) =>
    `${entry.lang} ${entry.label}: "${entry.source}" = "${entry.target}"`
  )
  return `\n\nCourse reference (use only when relevant):\n${lines.join("\n")}`
}

export function buildChatMessages(
  history: AiChatMessage[],
  question: string,
  language?: string,
): Array<{ role: string; content: string }> {
  const cleanHistory = history
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_AI_HISTORY_TURNS * 2)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_AI_MESSAGE_CHARS) }))

  return [
    { role: "system", content: AI_SYSTEM_PROMPT + buildGroundingContext(question, language) },
    ...cleanHistory,
    { role: "user", content: question },
  ]
}

/** Extract text from one SSE line returned by Workers AI streaming endpoints. */
export function parseAiStreamChunk(line: string): string {
  const trimmed = line.trim()
  if (!trimmed.startsWith("data:")) return ""
  const payload = trimmed.slice(5).trim()
  if (!payload || payload === "[DONE]") return ""
  try {
    const data = JSON.parse(payload)
    if (typeof data?.response === "string") return data.response
    if (typeof data?.delta === "string") return data.delta
    const choice = data?.choices?.[0]
    if (typeof choice?.delta?.content === "string") return choice.delta.content
    if (typeof choice?.text === "string") return choice.text
  } catch {
    // Ignore malformed / partial SSE frames.
  }
  return ""
}

/** Extract text from a non-streaming Workers AI result. */
export function extractAiText(result: unknown): string {
  if (typeof result === "string") return result
  if (result && typeof result === "object") {
    const r = result as Record<string, unknown>
    if (typeof r.response === "string") return r.response
    if (typeof r.text === "string") return r.text
    if (r.result && typeof r.result === "object") {
      const inner = extractAiText(r.result)
      if (inner) return inner
    }
    const choice = (r.choices as Array<Record<string, unknown>> | undefined)?.[0]
    if (typeof (choice?.message as Record<string, unknown> | undefined)?.content === "string") {
      return (choice?.message as Record<string, string>).content
    }
  }
  return ""
}

/** Match SpeakButton's Krio normalization so synthesized voices read Krio clearly. */
export function normalizeKrioForSpeech(text: string): string {
  return text.replace(/[ɛè]/g, "e").replace(/[ɔò]/g, "o")
}
