import {
  AI_CHAT_MODEL,
  AI_STT_MODEL,
  AI_TTS_MODEL,
  AI_TTS_SPEAKER,
  MAX_AI_AUDIO_BYTES,
  MAX_AI_MESSAGE_CHARS,
  MAX_AI_TTS_CHARS,
  buildChatMessages,
  extractAiText,
  parseAiStreamChunk,
  type AiChatMessage,
} from "../src/lib/ai-shared"

export interface AiEnv {
  AI?: Ai
  DB: D1Database
  AI_CHAT_MODEL?: string
  AI_STT_MODEL?: string
  AI_TTS_MODEL?: string
  AI_TTS_SPEAKER?: string
}

const MAX_BLOB_BYTES = 1_500_000
const RATE_WINDOW_MS = 60_000
const RATE_LIMITS: Record<string, number> = { chat: 30, tts: 20, transcribe: 20 }

const rateBuckets = new Map<string, number[]>()

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

function rateLimited(route: string, request: Request): boolean {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'local'
  const key = `${route}:${ip}`
  const now = Date.now()
  const hits = (rateBuckets.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS)
  if (hits.length >= (RATE_LIMITS[route] || 30)) {
    rateBuckets.set(key, hits)
    return true
  }
  hits.push(now)
  rateBuckets.set(key, hits)
  // Keep the map bounded across many ephemeral IPs.
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets) {
      if (v.every((t) => now - t >= RATE_WINDOW_MS)) rateBuckets.delete(k)
    }
  }
  return false
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

function blobToBytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) return value
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  if (Array.isArray(value)) return new Uint8Array(value as number[])
  return new Uint8Array(0)
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json()
    return body && typeof body === 'object' ? body as Record<string, unknown> : {}
  } catch {
    return {}
  }
}

async function getCachedTts(env: AiEnv, key: string): Promise<Uint8Array | null> {
  const row = await env.DB.prepare('SELECT data FROM audio_blobs WHERE key = ?')
    .bind(key).first<{ data: unknown }>()
  if (!row?.data) return null
  const bytes = blobToBytes(row.data)
  return bytes.length ? bytes : null
}

async function putCachedTts(env: AiEnv, key: string, bytes: Uint8Array): Promise<void> {
  if (bytes.byteLength > MAX_BLOB_BYTES) return
  await env.DB.prepare(`
    INSERT INTO audio_blobs (key, mime, data, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at
  `).bind(key, 'audio/mpeg', bytes as ArrayBuffer, new Date().toISOString()).run()
}

async function handleChat(request: Request, env: AiEnv): Promise<Response> {
  if (!env.AI) return json({ error: 'ai-unavailable', message: 'Workers AI binding is not configured.' }, 503)
  if (rateLimited('chat', request)) return json({ error: 'rate-limited', message: 'Too many messages. Please wait a minute.' }, 429)

  const payload = await readJson(request)
  const question = typeof payload.message === 'string' ? payload.message.trim() : ''
  if (!question) return json({ error: 'empty-message' }, 400)
  if (question.length > MAX_AI_MESSAGE_CHARS) {
    return json({ error: 'message-too-long', message: `Please keep messages under ${MAX_AI_MESSAGE_CHARS} characters.` }, 400)
  }

  const history = Array.isArray(payload.history) ? payload.history as AiChatMessage[] : []
  const language = typeof payload.language === 'string' ? payload.language : undefined
  const model = env.AI_CHAT_MODEL || AI_CHAT_MODEL
  const messages = buildChatMessages(history, question, language)

  try {
    const stream = await env.AI.run(model, { messages, stream: true } as Record<string, unknown>) as unknown
    if (stream instanceof ReadableStream) {
      const reader = stream.getReader()
      const decoder = new TextDecoder()
      const encoder = new TextEncoder()
      let buffer = ''
      const body = new ReadableStream<Uint8Array>({
        async pull(controller) {
          while (true) {
            const { value, done } = await reader.read()
            if (done) {
              const tail = parseAiStreamChunk(buffer)
              if (tail) controller.enqueue(encoder.encode(tail))
              controller.close()
              return
            }
            buffer += decoder.decode(value as Uint8Array, { stream: true })
            const lines = buffer.split(/\r?\n/)
            buffer = lines.pop() || ''
            let out = ''
            for (const line of lines) out += parseAiStreamChunk(line)
            if (out) {
              controller.enqueue(encoder.encode(out))
              return
            }
          }
        },
        cancel(reason) {
          reader.cancel(reason).catch(() => {})
        },
      })
      return new Response(body, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Accel-Buffering': 'no',
        },
      })
    }
    // Some models do not stream; fall back to a single completion.
    const result = await env.AI.run(model, { messages } as Record<string, unknown>)
    const text = extractAiText(result)
    return new Response(text, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI request failed'
    return json({ error: 'ai-failed', message }, 502)
  }
}

async function handleTranscribe(request: Request, env: AiEnv): Promise<Response> {
  if (!env.AI) return json({ error: 'ai-unavailable', message: 'Workers AI binding is not configured.' }, 503)
  if (rateLimited('transcribe', request)) return json({ error: 'rate-limited' }, 429)

  let audioBytes: Uint8Array
  let language = ''
  try {
    const form = await request.formData()
    const file = form.get('audio')
    if (!(file instanceof File)) return json({ error: 'missing-audio' }, 400)
    audioBytes = new Uint8Array(await file.arrayBuffer())
    language = typeof form.get('language') === 'string' ? String(form.get('language')) : ''
  } catch {
    return json({ error: 'invalid-audio' }, 400)
  }
  if (!audioBytes.length || audioBytes.byteLength > MAX_AI_AUDIO_BYTES) {
    return json({ error: 'audio-too-large' }, 413)
  }

  const model = env.AI_STT_MODEL || AI_STT_MODEL
  const input: Record<string, unknown> = {
    audio: bytesToBase64(audioBytes),
    task: 'transcribe',
  }
  if (language && language !== 'krio' && /^[a-z]{2}$/i.test(language)) input.language = language.toLowerCase()

  try {
    const result = await env.AI.run(model, input)
    const text = typeof (result as Record<string, unknown>)?.text === 'string'
      ? String((result as Record<string, unknown>).text)
      : extractAiText(result)
    return json({ text: text.trim() })
  } catch (err) {
    return json({ error: 'transcribe-failed', message: err instanceof Error ? err.message : 'Transcription failed' }, 502)
  }
}

async function handleTts(request: Request, env: AiEnv): Promise<Response> {
  if (!env.AI) return json({ error: 'ai-unavailable', message: 'Workers AI binding is not configured.' }, 503)
  if (rateLimited('tts', request)) return json({ error: 'rate-limited' }, 429)

  const payload = await readJson(request)
  const text = typeof payload.text === 'string' ? payload.text.trim().slice(0, MAX_AI_TTS_CHARS) : ''
  if (!text) return json({ error: 'empty-text' }, 400)

  const speaker = typeof payload.speaker === 'string' && /^[a-z]+$/i.test(payload.speaker)
    ? payload.speaker
    : (env.AI_TTS_SPEAKER || AI_TTS_SPEAKER)
  const key = `ai-tts/${speaker}/${await sha256Hex(text)}.mp3`
  const cached = await getCachedTts(env, key)
  if (cached) {
    return new Response(cached, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } })
  }

  const model = env.AI_TTS_MODEL || AI_TTS_MODEL
  try {
    const result = await env.AI.run(model, { text, speaker, encoding: 'mp3' } as Record<string, unknown>)
    let bytes: Uint8Array
    if (result instanceof ReadableStream) {
      bytes = new Uint8Array(await new Response(result as BodyInit).arrayBuffer())
    } else if (result instanceof Uint8Array) {
      bytes = result
    } else if (result instanceof ArrayBuffer) {
      bytes = new Uint8Array(result)
    } else if (result && typeof result === 'object' && typeof (result as Record<string, unknown>).audio === 'string') {
      bytes = base64ToBytes(String((result as Record<string, unknown>).audio))
    } else {
      return json({ error: 'tts-failed' }, 502)
    }
    if (!bytes.length) return json({ error: 'tts-failed' }, 502)
    await putCachedTts(env, key, bytes)
    return new Response(bytes, {
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable' },
    })
  } catch (err) {
    return json({ error: 'tts-failed', message: err instanceof Error ? err.message : 'Speech synthesis failed' }, 502)
  }
}

export async function handleAiApi(request: Request, env: AiEnv, url: URL): Promise<Response | null> {
  const path = url.pathname
  if (!path.startsWith('/api/ai/') || request.method !== 'POST') return null
  if (path === '/api/ai/chat') return handleChat(request, env)
  if (path === '/api/ai/transcribe') return handleTranscribe(request, env)
  if (path === '/api/ai/tts') return handleTts(request, env)
  return json({ error: 'not-found' }, 404)
}
