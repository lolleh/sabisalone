import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import os from 'os'
import fs from 'fs'
import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import crypto from 'crypto'

const execFileAsync = promisify(execFile)

// Local fallback speech engines for browsers without voices for a language
// (e.g. Chrome on Linux has no Arabic, Swahili, or Mende voices installed).
const ESPEAK_VOICES: Record<string, string> = {
  chinese: 'cmn',
  spanish: 'es',
  arabic: 'ar',
  swahili: 'sw',
  'kenyan-swahili': 'sw',
  krio: 'en-gb',
}

const MENDE_TTS_PORT = Number(process.env.MMS_TTS_PORT || 5175)
const MENDE_TTS_URL = `http://127.0.0.1:${MENDE_TTS_PORT}`
const MENDE_TTS_SCRIPT = path.resolve(__dirname, 'scripts/tts_mende.py')

const MAX_TEXT_LENGTH = 300
const cache = new Map<string, Buffer>()
let mendeStart: Promise<void> | null = null

async function pingMende(): Promise<boolean> {
  try {
    const res = await fetch(`${MENDE_TTS_URL}/health`, { signal: AbortSignal.timeout(800) })
    return res.ok
  } catch {
    return false
  }
}

async function ensureMendeServer(): Promise<void> {
  if (await pingMende()) return
  if (!mendeStart) {
    mendeStart = (async () => {
      if (!fs.existsSync(MENDE_TTS_SCRIPT)) throw new Error('mende-tts-script-missing')
      const child = spawn('python3', [MENDE_TTS_SCRIPT], {
        cwd: __dirname,
        env: { ...process.env, MMS_TTS_PORT: String(MENDE_TTS_PORT) },
        stdio: 'ignore',
        detached: true,
      })
      child.unref()
      // Wait for the local service to become healthy (model loads on first use).
      for (let i = 0; i < 240; i++) {
        await new Promise((r) => setTimeout(r, 500))
        if (await pingMende()) return
      }
      throw new Error('mende-tts-start-timeout')
    })().finally(() => { mendeStart = null })
  }
  return mendeStart
}

async function synthesize(text: string, lang: string): Promise<Buffer> {
  const voice = ESPEAK_VOICES[lang]
  const key = `${lang}:${text}`
  const cached = cache.get(key)
  if (cached) return cached

  const file = path.join(os.tmpdir(), `langlearn-tts-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`)
  try {
    await execFileAsync('espeak-ng', [
      '-v', voice,
      '-s', '135',
      '-p', '45',
      '-w', file,
      '--', text,
    ], { timeout: 8000 })
    const audio = await fs.promises.readFile(file)
    if (cache.size > 500) cache.clear()
    cache.set(key, audio)
    return audio
  } finally {
    await fs.promises.rm(file, { force: true })
  }
}

async function synthesizeMende(text: string): Promise<Buffer> {
  const key = `mende:${text}`
  const cached = cache.get(key)
  if (cached) return cached

  await ensureMendeServer()
  const res = await fetch(`${MENDE_TTS_URL}/synthesize?text=${encodeURIComponent(text)}`, {
    signal: AbortSignal.timeout(60000),
  })
  if (!res.ok) throw new Error('mende-tts-error')
  const audio = Buffer.from(await res.arrayBuffer())
  if (cache.size > 500) cache.clear()
  cache.set(key, audio)
  return audio
}

type AudioEntry = {
  lang: string
  id: string
  kind: 'word' | 'sentence'
  text: string
  file: string
  mime: string
  updatedAt: string
}

const AUDIO_DB_DIR = path.resolve(__dirname, 'data')
const AUDIO_FILES_DIR = path.join(AUDIO_DB_DIR, 'audio')
const AUDIO_DB_FILE = path.join(AUDIO_DB_DIR, 'audio-db.json')

const ADMIN_USER = process.env.LANGLEARN_ADMIN_USER || 'admin'
const ADMIN_PASSWORD = process.env.LANGLEARN_ADMIN_PASSWORD || 'admin123'
const ADMIN_SESSIONS = new Map<string, { user: string; expires: number }>()

function parseCookies(header: string | undefined) {
  const out: Record<string, string> = {}
  for (const part of (header || '').split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (!k) continue
    out[k] = decodeURIComponent(rest.join('=') || '')
  }
  return out
}

function getAdminSession(req: any) {
  const token = parseCookies(req.headers?.cookie).admin_session
  if (!token) return null
  const session = ADMIN_SESSIONS.get(token)
  if (!session) return null
  if (session.expires < Date.now()) {
    ADMIN_SESSIONS.delete(token)
    return null
  }
  return session
}

function requireAdmin(req: any, res: any): boolean {
  if (getAdminSession(req)) return true
  res.statusCode = 401
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ error: 'unauthorized' }))
  return false
}

function audioKey(lang: string, kind: string, id: string) {
  return `${lang}:${kind}:${id}`
}

function safeName(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120)
}

function readAudioDb(): { entries: Record<string, AudioEntry> } {
  try {
    const raw = fs.readFileSync(AUDIO_DB_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.entries && typeof parsed.entries === 'object') {
      return parsed as { entries: Record<string, AudioEntry> }
    }
  } catch { /* ignore */ }
  return { entries: {} }
}

function writeAudioDb(db: { entries: Record<string, AudioEntry> }) {
  fs.mkdirSync(AUDIO_DB_DIR, { recursive: true })
  fs.writeFileSync(AUDIO_DB_FILE, JSON.stringify(db, null, 2))
}

function readBody(req: import('http').IncomingMessage, limit = 20 * 1024 * 1024): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('body-too-large'))
        req.destroy()
        return
      }
      chunks.push(Buffer.from(chunk))
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function extForMime(mime: string) {
  const m = mime.toLowerCase()
  if (m.includes('webm')) return 'webm'
  if (m.includes('ogg')) return 'ogg'
  if (m.includes('mp4') || m.includes('m4a')) return 'm4a'
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3'
  if (m.includes('wav') || m.includes('wave')) return 'wav'
  return 'bin'
}

function audioDbPlugin(): Plugin {
  const middleware = async (req: any, res: any, next: () => void) => {
    const url = new URL(req.url || '/', 'http://localhost')

    if (url.pathname === '/api/admin/login' && req.method === 'POST') {
      try {
        const body = await readBody(req, 1024 * 64)
        const payload = JSON.parse(body.toString('utf8') || '{}') as { username?: string; password?: string }
        const username = String(payload.username || '')
        const password = String(payload.password || '')
        if (username !== ADMIN_USER || password !== ADMIN_PASSWORD) {
          res.statusCode = 401
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'invalid-credentials' }))
          return
        }
        const token = crypto.randomBytes(24).toString('hex')
        ADMIN_SESSIONS.set(token, { user: username, expires: Date.now() + 1000 * 60 * 60 * 12 })
        res.statusCode = 200
        res.setHeader('Set-Cookie', `admin_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 12}`)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ok: true, user: username }))
      } catch (err: any) {
        res.statusCode = 400
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: err?.message || 'bad-request' }))
      }
      return
    }

    if (url.pathname === '/api/admin/logout' && req.method === 'POST') {
      const token = parseCookies(req.headers?.cookie).admin_session
      if (token) ADMIN_SESSIONS.delete(token)
      res.statusCode = 200
      res.setHeader('Set-Cookie', 'admin_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0')
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ ok: true }))
      return
    }

    if (url.pathname === '/api/admin/session' && req.method === 'GET') {
      const session = getAdminSession(req)
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ authenticated: !!session, user: session?.user || null }))
      return
    }

    if (!url.pathname.startsWith('/api/audio')) return next()

    try {
      if (url.pathname === '/api/audio/resolve' && req.method === 'GET') {
        const lang = url.searchParams.get('lang') || ''
        const id = url.searchParams.get('id') || ''
        const kind = url.searchParams.get('kind') || ''
        const entry = readAudioDb().entries[audioKey(lang, kind, id)]
        if (!entry) {
          res.statusCode = 404
          res.end('not-found')
          return
        }
        const filePath = path.join(AUDIO_FILES_DIR, entry.file)
        if (!fs.existsSync(filePath)) {
          res.statusCode = 404
          res.end('not-found')
          return
        }
        const data = await fs.promises.readFile(filePath)
        res.statusCode = 200
        res.setHeader('Content-Type', entry.mime || 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-store')
        res.end(data)
        return
      }

      if (url.pathname === '/api/audio-db' && req.method === 'GET') {
        if (!requireAdmin(req, res)) return
        const lang = url.searchParams.get('lang') || ''
        const db = readAudioDb()
        const entries = Object.values(db.entries).filter((e) => !lang || e.lang === lang)
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ entries }))
        return
      }

      if (url.pathname === '/api/audio-db' && req.method === 'POST') {
        if (!requireAdmin(req, res)) return
        const body = await readBody(req)
        const payload = JSON.parse(body.toString('utf8') || '{}') as {
          lang?: string; id?: string; kind?: string; text?: string; audioBase64?: string; mime?: string
        }
        const lang = String(payload.lang || '')
        const id = String(payload.id || '')
        const kind = payload.kind === 'sentence' ? 'sentence' : payload.kind === 'word' ? 'word' : ''
        const text = String(payload.text || '')
        const mime = String(payload.mime || 'audio/webm')
        const audioBase64 = String(payload.audioBase64 || '')
        if (!lang || !id || !kind || !audioBase64) {
          res.statusCode = 400
          res.end('missing-fields')
          return
        }
        const buf = Buffer.from(audioBase64, 'base64')
        if (!buf.length) {
          res.statusCode = 400
          res.end('empty-audio')
          return
        }
        fs.mkdirSync(AUDIO_FILES_DIR, { recursive: true })
        const db = readAudioDb()
        const key = audioKey(lang, kind, id)
        const prev = db.entries[key]
        if (prev?.file) {
          const prevPath = path.join(AUDIO_FILES_DIR, prev.file)
          if (fs.existsSync(prevPath)) await fs.promises.rm(prevPath, { force: true })
        }
        const ext = extForMime(mime)
        const file = `${safeName(lang)}__${safeName(kind)}__${safeName(id)}__${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`
        await fs.promises.writeFile(path.join(AUDIO_FILES_DIR, file), buf)
        const entry: AudioEntry = { lang, id, kind, text, file, mime, updatedAt: new Date().toISOString() }
        db.entries[key] = entry
        writeAudioDb(db)
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ok: true, entry }))
        return
      }

      if (url.pathname === '/api/audio-db' && req.method === 'DELETE') {
        if (!requireAdmin(req, res)) return
        const lang = url.searchParams.get('lang') || ''
        const id = url.searchParams.get('id') || ''
        const kind = url.searchParams.get('kind') || ''
        const key = audioKey(lang, kind, id)
        const db = readAudioDb()
        const prev = db.entries[key]
        if (prev?.file) {
          const prevPath = path.join(AUDIO_FILES_DIR, prev.file)
          if (fs.existsSync(prevPath)) await fs.promises.rm(prevPath, { force: true })
        }
        delete db.entries[key]
        writeAudioDb(db)
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ok: true }))
        return
      }

      res.statusCode = 404
      res.end('not-found')
    } catch (err: any) {
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: err?.message || 'audio-db-error' }))
    }
  }

  return {
    name: 'audio-db',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

function localTts(): Plugin {
  const middleware = async (req: { url?: string; method?: string }, res: {
    statusCode: number
    setHeader: (name: string, value: string) => void
    end: (body?: string | Buffer) => void
  }, next: () => void) => {
    const url = new URL(req.url || '/', 'http://localhost')
    if (url.pathname !== '/api/tts') return next()
    if (req.method !== 'GET') {
      res.statusCode = 405
      res.end('Method not allowed')
      return
    }

    const lang = url.searchParams.get('lang') || ''
    const rawText = (url.searchParams.get('text') || '').replace(/[\x00-\x1f\x7f]/g, '').trim()
    if ((lang !== 'mende' && !ESPEAK_VOICES[lang]) || !rawText) {
      res.statusCode = 400
      res.end('Missing or invalid text/lang')
      return
    }
    const text = rawText.slice(0, MAX_TEXT_LENGTH)
    // Krio's ɛ and ɔ are not pronounced by English voices.
    const spoken = lang === 'krio' ? text.replace(/[ɛè]/g, 'e').replace(/[ɔò]/g, 'o') : text

    try {
      const audio = lang === 'mende' ? await synthesizeMende(text) : await synthesize(spoken, lang)
      res.statusCode = 200
      res.setHeader('Content-Type', 'audio/wav')
      res.setHeader('Cache-Control', 'public, max-age=86400')
      res.end(audio)
    } catch {
      res.statusCode = 503
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'tts-unavailable' }))
    }
  }

  return {
    name: 'local-tts-fallback',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

export default defineConfig({
  plugins: [react(), localTts(), audioDbPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
})
