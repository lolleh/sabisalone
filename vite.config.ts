import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import os from 'os'
import fs from 'fs'
import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import {
  AI_CHAT_MODEL,
  AI_STT_MODEL,
  AI_TTS_MODEL,
  AI_TTS_SPEAKER,
  MAX_AI_MESSAGE_CHARS,
  MAX_AI_TTS_CHARS,
  buildChatMessages,
  parseAiStreamChunk,
  type AiChatMessage,
} from './src/lib/ai-shared'
import crypto from 'crypto'

const execFileAsync = promisify(execFile)

// Local fallback speech engines for browsers without voices for a language
// (e.g. Chrome on Linux may have no Mende voice installed).
const ESPEAK_VOICES: Record<string, string> = {
  krio: 'en-gb',
}

const MAX_TEXT_LENGTH = 300
const cache = new Map<string, Buffer>()

type MmsLang = { port: number; model: string; modelDir: string }
const MMS_LANGS: Record<string, MmsLang> = {
  mende:    { port: Number(process.env.MMS_TTS_PORT || 5175),     model: 'facebook/mms-tts-men', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-men') },
  temne:    { port: Number(process.env.MMS_TTS_TEM_PORT || 5177), model: 'facebook/mms-tts-tem', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-tem') },
  fullah:   { port: Number(process.env.MMS_TTS_FUL_PORT || 5178), model: 'facebook/mms-tts-ful', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-ful') },
  limba:    { port: Number(process.env.MMS_TTS_LIA_PORT || 5179), model: 'facebook/mms-tts-lia', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-lia') },
  kono:     { port: Number(process.env.MMS_TTS_KNO_PORT || 5180), model: 'facebook/mms-tts-kno', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-kno') },
  kissi:    { port: Number(process.env.MMS_TTS_KSS_PORT || 5181), model: 'facebook/mms-tts-kss', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-kss') },
  kuranko:  { port: Number(process.env.MMS_TTS_KNK_PORT || 5182), model: 'facebook/mms-tts-knk', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-knk') },
  mandingo: { port: Number(process.env.MMS_TTS_MNK_PORT || 5183), model: 'facebook/mms-tts-mnk', modelDir: path.resolve(__dirname, '.tts-cache/mms-tts-mnk') },
}

const mmsStarts = new Map<string, Promise<void>>()

async function pingMms(port: number): Promise<boolean> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(800) })
    return res.ok
  } catch {
    return false
  }
}

async function ensureMmsServer(lang: string): Promise<MmsLang> {
  const cfg = MMS_LANGS[lang]
  if (!cfg) throw new Error('mms-lang-unknown')
  if (await pingMms(cfg.port)) return cfg
  if (!mmsStarts.has(lang)) {
    mmsStarts.set(lang, (async () => {
      const script = path.resolve(__dirname, 'scripts/tts_mms.py')
      if (!fs.existsSync(script)) throw new Error('mms-tts-script-missing')
      const child = spawn('python3', [script], {
        cwd: __dirname,
        env: {
          ...process.env,
          MMS_TTS_PORT: String(cfg.port),
          MMS_TTS_MODEL: cfg.model,
          MMS_TTS_MODEL_DIR: cfg.modelDir,
          MMS_TTS_LANG: lang,
        },
        stdio: 'ignore',
        detached: true,
      })
      child.unref()
      for (let i = 0; i < 240; i++) {
        await new Promise((r) => setTimeout(r, 500))
        if (await pingMms(cfg.port)) return
      }
      throw new Error(`${lang}-tts-start-timeout`)
    })().finally(() => { mmsStarts.delete(lang) }))
  }
  await mmsStarts.get(lang)
  return cfg
}

async function synthesizeMms(text: string, lang: string): Promise<Buffer> {
  const key = `${lang}:${text}`
  const cached = cache.get(key)
  if (cached) return cached
  const cfg = await ensureMmsServer(lang)
  const res = await fetch(`http://127.0.0.1:${cfg.port}/synthesize?text=${encodeURIComponent(text)}`, {
    signal: AbortSignal.timeout(60000),
  })
  if (!res.ok) throw new Error(`${lang}-tts-error`)
  const audio = Buffer.from(await res.arrayBuffer())
  if (cache.size > 500) cache.clear()
  cache.set(key, audio)
  return audio
}

async function synthesize(text: string, lang: string): Promise<Buffer> {
  const voice = ESPEAK_VOICES[lang]
  const key = `${lang}:${text}`
  const cached = cache.get(key)
  if (cached) return cached

  const file = path.join(os.tmpdir(), `sabisalone-tts-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`)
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

type AudioEntry = {
  lang: string
  id: string
  kind: 'word' | 'sentence'
  text: string
  file: string
  mime: string
  updatedAt: string
  selectedSubmissionId?: string
}

type AudioSubmission = {
  sid: string
  lang: string
  id: string
  kind: 'word' | 'sentence'
  text: string
  file: string
  mime: string
  uploadedBy: string
  uploadedByName: string
  createdAt: string
}

type UserRole = 'system_admin' | 'audio_trainer'
type User = { id: string; username: string; passwordHash: string; role: UserRole; active: boolean; createdAt: string; updatedAt: string }

const AUDIO_DB_DIR = path.resolve(__dirname, 'data')
const AUDIO_FILES_DIR = path.join(AUDIO_DB_DIR, 'audio')
const AUDIO_DB_FILE = path.join(AUDIO_DB_DIR, 'audio-db.json')
const AUDIO_SUBMISSIONS_FILE = path.join(AUDIO_DB_DIR, 'audio-submissions.json')
const USERS_FILE = path.join(AUDIO_DB_DIR, 'users.json')

const ADMIN_USER = process.env.SABISALONE_ADMIN_USER || process.env.SABITOK_ADMIN_USER || process.env.LANGLEARN_ADMIN_USER || 'admin'
const ADMIN_PASSWORD = process.env.SABISALONE_ADMIN_PASSWORD || process.env.SABITOK_ADMIN_PASSWORD || process.env.LANGLEARN_ADMIN_PASSWORD || 'admin123'
const ADMIN_SESSIONS = new Map<string, { userId: string; username: string; role: UserRole; expires: number }>()

function hashPassword(pw: string) {
  return crypto.createHash('sha256').update(String(pw)).digest('hex')
}

function readUsersDb(): { users: User[] } {
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.users)) return parsed as { users: User[] }
  } catch { /* ignore */ }
  // Seed default system admin
  const now = new Date().toISOString()
  const seeded: { users: User[] } = {
    users: [{
      id: 'usr_admin',
      username: ADMIN_USER,
      passwordHash: hashPassword(ADMIN_PASSWORD),
      role: 'system_admin',
      active: true,
      createdAt: now,
      updatedAt: now,
    }]
  }
  writeUsersDb(seeded)
  return seeded
}

function writeUsersDb(db: { users: User[] }) {
  fs.mkdirSync(AUDIO_DB_DIR, { recursive: true })
  fs.writeFileSync(USERS_FILE, JSON.stringify(db, null, 2))
}

function getUserByUsername(username: string) {
  return readUsersDb().users.find((u) => u.username.toLowerCase() === username.toLowerCase()) || null
}

function getUserById(id: string) {
  return readUsersDb().users.find((u) => u.id === id) || null
}

function publicUser(u: User) {
  return { id: u.id, username: u.username, role: u.role, active: u.active, createdAt: u.createdAt, updatedAt: u.updatedAt }
}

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
  // ensure user still exists/active
  const user = getUserById(session.userId)
  if (!user || !user.active) {
    ADMIN_SESSIONS.delete(token)
    return null
  }
  // refresh role/username from source of truth
  session.role = user.role
  session.username = user.username
  return session
}

function requireAuth(req: any, res: any, roles?: UserRole[]): NonNullable<ReturnType<typeof getAdminSession>> | null {
  const session = getAdminSession(req)
  if (!session) {
    res.statusCode = 401
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'unauthorized' }))
    return null
  }
  if (roles && !roles.includes(session.role)) {
    res.statusCode = 403
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'forbidden' }))
    return null
  }
  return session
}

function requireAdmin(req: any, res: any): boolean {
  return !!requireAuth(req, res)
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

function readSubmissionsDb(): { submissions: Record<string, AudioSubmission[]> } {
  try {
    const raw = fs.readFileSync(AUDIO_SUBMISSIONS_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.submissions && typeof parsed.submissions === 'object') {
      return parsed as { submissions: Record<string, AudioSubmission[]> }
    }
  } catch { /* ignore */ }
  return { submissions: {} }
}

function writeSubmissionsDb(db: { submissions: Record<string, AudioSubmission[]> }) {
  fs.mkdirSync(AUDIO_DB_DIR, { recursive: true })
  fs.writeFileSync(AUDIO_SUBMISSIONS_FILE, JSON.stringify(db, null, 2))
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

function sendJson(res: any, status: number, payload: any) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

function audioDbPlugin(): Plugin {
  const middleware = async (req: any, res: any, next: () => void) => {
    const url = new URL(req.url || '/', 'http://localhost')

    // ---- Auth ----
    if (url.pathname === '/api/admin/login' && req.method === 'POST') {
      try {
        const body = await readBody(req, 1024 * 64)
        const payload = JSON.parse(body.toString('utf8') || '{}') as { username?: string; password?: string }
        const username = String(payload.username || '')
        const password = String(payload.password || '')
        const user = getUserByUsername(username)
        if (!user || user.passwordHash !== hashPassword(password)) {
          return sendJson(res, 401, { error: 'invalid-credentials' })
        }
        if (!user.active) {
          return sendJson(res, 403, { error: 'account-suspended' })
        }
        const token = crypto.randomBytes(24).toString('hex')
        ADMIN_SESSIONS.set(token, { userId: user.id, username: user.username, role: user.role, expires: Date.now() + 1000 * 60 * 60 * 12 })
        res.statusCode = 200
        res.setHeader('Set-Cookie', `admin_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 12}`)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ok: true, user: publicUser(user) }))
      } catch (err: any) {
        sendJson(res, 400, { error: err?.message || 'bad-request' })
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
      if (!session) return sendJson(res, 200, { authenticated: false, user: null })
      const user = getUserById(session.userId)
      if (!user) return sendJson(res, 200, { authenticated: false, user: null })
      return sendJson(res, 200, { authenticated: true, user: publicUser(user) })
    }

    // ---- User management (system_admin only) ----
    if (url.pathname === '/api/admin/users' && req.method === 'GET') {
      const session = requireAuth(req, res, ['system_admin'])
      if (!session) return
      const db = readUsersDb()
      return sendJson(res, 200, { users: db.users.map(publicUser) })
    }

    if (url.pathname === '/api/admin/users' && req.method === 'POST') {
      const session = requireAuth(req, res, ['system_admin'])
      if (!session) return
      try {
        const body = await readBody(req, 1024 * 64)
        const payload = JSON.parse(body.toString('utf8') || '{}') as { username?: string; password?: string; role?: UserRole }
        const username = String(payload.username || '').trim()
        const password = String(payload.password || '')
        const role = payload.role === 'audio_trainer' ? 'audio_trainer' : payload.role === 'system_admin' ? 'system_admin' : null
        if (!username || !password || !role) return sendJson(res, 400, { error: 'missing-fields' })
        if (password.length < 4) return sendJson(res, 400, { error: 'password-too-short' })
        const db = readUsersDb()
        if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
          return sendJson(res, 409, { error: 'username-exists' })
        }
        const now = new Date().toISOString()
        const user: User = { id: `usr_${crypto.randomBytes(6).toString('hex')}`, username, passwordHash: hashPassword(password), role, active: true, createdAt: now, updatedAt: now }
        db.users.push(user)
        writeUsersDb(db)
        return sendJson(res, 200, { ok: true, user: publicUser(user) })
      } catch (err: any) {
        return sendJson(res, 400, { error: err?.message || 'bad-request' })
      }
    }

    if (url.pathname.startsWith('/api/admin/users/') && req.method === 'PATCH') {
      const session = requireAuth(req, res, ['system_admin'])
      if (!session) return
      const id = decodeURIComponent(url.pathname.split('/').pop() || '')
      try {
        const body = await readBody(req, 1024 * 64)
        const payload = JSON.parse(body.toString('utf8') || '{}') as { username?: string; password?: string; role?: UserRole; active?: boolean }
        const db = readUsersDb()
        const user = db.users.find((u) => u.id === id)
        if (!user) return sendJson(res, 404, { error: 'not-found' })
        if (typeof payload.username === 'string' && payload.username.trim()) {
          const next = payload.username.trim()
          if (db.users.some((u) => u.id !== id && u.username.toLowerCase() === next.toLowerCase())) {
            return sendJson(res, 409, { error: 'username-exists' })
          }
          user.username = next
        }
        if (typeof payload.password === 'string' && payload.password) {
          if (payload.password.length < 4) return sendJson(res, 400, { error: 'password-too-short' })
          user.passwordHash = hashPassword(payload.password)
        }
        if (payload.role === 'system_admin' || payload.role === 'audio_trainer') user.role = payload.role
        if (typeof payload.active === 'boolean') {
          // prevent suspending the last active system admin
          if (!payload.active && user.role === 'system_admin') {
            const otherAdmins = db.users.filter((u) => u.id !== user.id && u.role === 'system_admin' && u.active)
            if (otherAdmins.length === 0) return sendJson(res, 400, { error: 'cannot-suspend-last-admin' })
          }
          user.active = payload.active
        }
        // prevent demoting the last active system admin
        if (user.role !== 'system_admin') {
          const admins = db.users.filter((u) => u.role === 'system_admin' && u.active)
          if (admins.length === 0) return sendJson(res, 400, { error: 'cannot-remove-last-admin' })
        }
        user.updatedAt = new Date().toISOString()
        writeUsersDb(db)
        // if user was suspended, invalidate their sessions
        if (!user.active) {
          for (const [tok, s] of ADMIN_SESSIONS.entries()) if (s.userId === user.id) ADMIN_SESSIONS.delete(tok)
        }
        return sendJson(res, 200, { ok: true, user: publicUser(user) })
      } catch (err: any) {
        return sendJson(res, 400, { error: err?.message || 'bad-request' })
      }
    }

    // ---- Audio DB ----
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

      if (url.pathname === '/api/audio/resolve-submission' && req.method === 'GET') {
        const session = requireAuth(req, res)
        if (!session) return
        const lang = url.searchParams.get('lang') || ''
        const id = url.searchParams.get('id') || ''
        const kind = url.searchParams.get('kind') || ''
        const sid = url.searchParams.get('sid') || ''
        const key = audioKey(lang, kind, id)
        const sub = (readSubmissionsDb().submissions[key] || []).find((s) => s.sid === sid)
        if (!sub) { res.statusCode = 404; res.end('not-found'); return }
        const filePath = path.join(AUDIO_FILES_DIR, sub.file)
        if (!fs.existsSync(filePath)) { res.statusCode = 404; res.end('not-found'); return }
        const data = await fs.promises.readFile(filePath)
        res.statusCode = 200
        res.setHeader('Content-Type', sub.mime || 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-store')
        res.end(data)
        return
      }

      if (url.pathname === '/api/audio-db' && req.method === 'GET') {
        const session = requireAuth(req, res)
        if (!session) return
        const lang = url.searchParams.get('lang') || ''
        const db = readAudioDb()
        const subsDb = readSubmissionsDb()
        const entries = Object.values(db.entries).filter((e) => !lang || e.lang === lang)
        const submissions = Object.values(subsDb.submissions)
          .flat()
          .filter((e) => !lang || e.lang === lang)
        return sendJson(res, 200, { entries, submissions })
      }

      if (url.pathname === '/api/audio-db/submission' && req.method === 'POST') {
        const session = requireAuth(req, res)
        if (!session) return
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
        if (!lang || !id || !kind || !audioBase64) return sendJson(res, 400, { error: 'missing-fields' })
        const buf = Buffer.from(audioBase64, 'base64')
        if (!buf.length) return sendJson(res, 400, { error: 'empty-audio' })

        const subsDb = readSubmissionsDb()
        const key = audioKey(lang, kind, id)
        const existing = subsDb.submissions[key] || []
        if (existing.length >= 4) return sendJson(res, 400, { error: 'max-4-submissions' })

        fs.mkdirSync(AUDIO_FILES_DIR, { recursive: true })
        const ext = extForMime(mime)
        const file = `sub__${safeName(lang)}__${safeName(kind)}__${safeName(id)}__${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`
        await fs.promises.writeFile(path.join(AUDIO_FILES_DIR, file), buf)
        const submission: AudioSubmission = {
          sid: `sub_${crypto.randomBytes(6).toString('hex')}`,
          lang, id, kind, text, file, mime,
          uploadedBy: session.userId,
          uploadedByName: session.username,
          createdAt: new Date().toISOString(),
        }
        subsDb.submissions[key] = [...existing, submission]
        writeSubmissionsDb(subsDb)
        return sendJson(res, 200, { ok: true, submission })
      }

      if (url.pathname === '/api/audio-db/submission' && req.method === 'DELETE') {
        const session = requireAuth(req, res)
        if (!session) return
        const lang = url.searchParams.get('lang') || ''
        const id = url.searchParams.get('id') || ''
        const kind = url.searchParams.get('kind') || ''
        const sid = url.searchParams.get('sid') || ''
        const key = audioKey(lang, kind, id)
        const subsDb = readSubmissionsDb()
        const list = subsDb.submissions[key] || []
        const sub = list.find((s) => s.sid === sid)
        if (!sub) return sendJson(res, 404, { error: 'submission-not-found' })

        const db = readAudioDb()
        const active = db.entries[key]
        const isActive = !!active && active.selectedSubmissionId === sid
        const isOwner = sub.uploadedBy === session.userId
        const isAdmin = session.role === 'system_admin'

        if (isActive) return sendJson(res, 400, { error: 'cannot-delete-active-submission' })
        if (!isAdmin && !isOwner) return sendJson(res, 403, { error: 'forbidden' })
        // Trainers can only delete their own unreviewed (non-active) submissions
        if (!isAdmin && isOwner) {
          // allowed
        }

        if (sub?.file) {
          const p = path.join(AUDIO_FILES_DIR, sub.file)
          if (fs.existsSync(p)) await fs.promises.rm(p, { force: true })
        }
        subsDb.submissions[key] = list.filter((s) => s.sid !== sid)
        writeSubmissionsDb(subsDb)
        return sendJson(res, 200, { ok: true })
      }

      if (url.pathname === '/api/audio-db/select' && req.method === 'POST') {
        const session = requireAuth(req, res, ['system_admin'])
        if (!session) return
        const body = await readBody(req, 1024 * 64)
        const payload = JSON.parse(body.toString('utf8') || '{}') as { lang?: string; id?: string; kind?: string; sid?: string }
        const lang = String(payload.lang || '')
        const id = String(payload.id || '')
        const kind = payload.kind === 'sentence' ? 'sentence' : payload.kind === 'word' ? 'word' : ''
        const sid = String(payload.sid || '')
        if (!lang || !id || !kind || !sid) return sendJson(res, 400, { error: 'missing-fields' })
        const key = audioKey(lang, kind, id)
        const subsDb = readSubmissionsDb()
        const sub = (subsDb.submissions[key] || []).find((s) => s.sid === sid)
        if (!sub) return sendJson(res, 404, { error: 'submission-not-found' })
        const srcPath = path.join(AUDIO_FILES_DIR, sub.file)
        if (!fs.existsSync(srcPath)) return sendJson(res, 404, { error: 'submission-file-missing' })

        fs.mkdirSync(AUDIO_FILES_DIR, { recursive: true })
        const db = readAudioDb()
        const prev = db.entries[key]
        if (prev?.file) {
          const prevPath = path.join(AUDIO_FILES_DIR, prev.file)
          if (fs.existsSync(prevPath)) await fs.promises.rm(prevPath, { force: true })
        }
        const ext = extForMime(sub.mime)
        const file = `${safeName(lang)}__${safeName(kind)}__${safeName(id)}__${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`
        await fs.promises.copyFile(srcPath, path.join(AUDIO_FILES_DIR, file))
        const entry: AudioEntry = { lang, id, kind, text: sub.text, file, mime: sub.mime, updatedAt: new Date().toISOString(), selectedSubmissionId: sid }
        db.entries[key] = entry
        writeAudioDb(db)
        return sendJson(res, 200, { ok: true, entry })
      }

      // Direct override (system admin only)
      if (url.pathname === '/api/audio-db' && req.method === 'POST') {
        const session = requireAuth(req, res, ['system_admin'])
        if (!session) return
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
        if (!lang || !id || !kind || !audioBase64) return sendJson(res, 400, { error: 'missing-fields' })
        const buf = Buffer.from(audioBase64, 'base64')
        if (!buf.length) return sendJson(res, 400, { error: 'empty-audio' })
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
        return sendJson(res, 200, { ok: true, entry })
      }

      if (url.pathname === '/api/audio-db' && req.method === 'DELETE') {
        const session = requireAuth(req, res, ['system_admin'])
        if (!session) return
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
        return sendJson(res, 200, { ok: true })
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
    const isMms = lang in MMS_LANGS
    if ((!isMms && !ESPEAK_VOICES[lang]) || !rawText) {
      res.statusCode = 400
      res.end('Missing or invalid text/lang')
      return
    }
    const text = rawText.slice(0, MAX_TEXT_LENGTH)
    // Krio's ɛ and ɔ are not pronounced by English voices.
    const spoken = lang === 'krio' ? text.replace(/[ɛè]/g, 'e').replace(/[ɔò]/g, 'o') : text

    try {
      const audio = isMms ? await synthesizeMms(text, lang) : await synthesize(spoken, lang)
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

function loadDevVars(): Record<string, string> {
  const vars: Record<string, string> = {}
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, '.dev.vars'), 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match) continue
      vars[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
    }
  } catch {
    // .dev.vars is optional; fall back to process.env.
  }
  return vars
}

function loadWranglerOAuthToken(): string {
  try {
    const configPath = path.join(os.homedir(), '.config', '.wrangler', 'config', 'default.toml')
    const raw = fs.readFileSync(configPath, 'utf8')
    const match = raw.match(/^oauth_token\s*=\s*["']?([^"'\n]+)["']?/m)
    return match ? match[1].trim() : ''
  } catch {
    return ''
  }
}

function aiPlugin(): Plugin {
  const devVars = loadDevVars()
  const accountId = devVars.CLOUDFLARE_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID || ''
  const apiToken = devVars.CLOUDFLARE_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN || loadWranglerOAuthToken() || ''
  const chatModel = devVars.AI_CHAT_MODEL || process.env.AI_CHAT_MODEL || AI_CHAT_MODEL
  const sttModel = devVars.AI_STT_MODEL || process.env.AI_STT_MODEL || AI_STT_MODEL
  const ttsModel = devVars.AI_TTS_MODEL || process.env.AI_TTS_MODEL || AI_TTS_MODEL
  const ttsSpeaker = devVars.AI_TTS_SPEAKER || process.env.AI_TTS_SPEAKER || AI_TTS_SPEAKER
  const apiBase = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run`

  const headers = () => ({
    Authorization: `Bearer ${apiToken}`,
    'Content-Type': 'application/json',
  })

  const middleware = async (
    req: { url?: string; method?: string; headers: Record<string, string | string[] | undefined> },
    res: {
      statusCode: number
      setHeader: (name: string, value: string) => void
      write: (chunk: string | Buffer) => void
      end: (body?: string | Buffer) => void
    },
    next: () => void,
  ) => {
    const url = new URL(req.url || '/', 'http://localhost')
    if (!url.pathname.startsWith('/api/ai/')) return next()
    if (req.method !== 'POST') {
      res.statusCode = 405
      res.end('Method not allowed')
      return
    }
    if (!accountId || !apiToken) {
      res.statusCode = 503
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({
        error: 'ai-unavailable',
        message: 'Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .dev.vars to use Sabi AI locally.',
      }))
      return
    }

    const chunks: Buffer[] = []
    for await (const chunk of req as unknown as AsyncIterable<Buffer | string>) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    }
    const rawBody = Buffer.concat(chunks)

    try {
      if (url.pathname === '/api/ai/chat') {
        const payload = JSON.parse(rawBody.toString('utf8') || '{}')
        const question = typeof payload.message === 'string' ? payload.message.trim() : ''
        if (!question || question.length > MAX_AI_MESSAGE_CHARS) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'invalid-message' }))
          return
        }
        const messages = buildChatMessages(
          Array.isArray(payload.history) ? payload.history as AiChatMessage[] : [],
          question,
          typeof payload.language === 'string' ? payload.language : undefined,
        )
        const upstream = await fetch(`${apiBase}/${chatModel}`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ messages, stream: true }),
        })
        if (!upstream.ok || !upstream.body) {
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'ai-failed', message: await upstream.text() }))
          return
        }
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        const reader = upstream.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        while (true) {
          const { value, done } = await reader.read()
          if (done) {
            const tail = parseAiStreamChunk(buffer)
            if (tail) res.end(tail)
            else res.end()
            return
          }
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split(/\r?\n/)
          buffer = lines.pop() || ''
          let out = ''
          for (const line of lines) out += parseAiStreamChunk(line)
          if (out) res.write(out)
        }
      }

      if (url.pathname === '/api/ai/tts') {
        const payload = JSON.parse(rawBody.toString('utf8') || '{}')
        const text = typeof payload.text === 'string' ? payload.text.trim().slice(0, MAX_AI_TTS_CHARS) : ''
        if (!text) {
          res.statusCode = 400
          res.end('Missing text')
          return
        }
        const speaker = typeof payload.speaker === 'string' && /^[a-z]+$/i.test(payload.speaker) ? payload.speaker : ttsSpeaker
        const upstream = await fetch(`${apiBase}/${ttsModel}`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ text, speaker, encoding: 'mp3' }),
        })
        if (!upstream.ok) {
          res.statusCode = 502
          res.end('Speech synthesis failed')
          return
        }
        res.statusCode = 200
        res.setHeader('Content-Type', 'audio/mpeg')
        res.setHeader('Cache-Control', 'public, max-age=86400')
        res.end(Buffer.from(await upstream.arrayBuffer()))
        return
      }

      if (url.pathname === '/api/ai/transcribe') {
        const contentType = String(req.headers['content-type'] || '')
        const request = new Request('http://localhost/api/ai/transcribe', {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: rawBody,
        })
        const form = await request.formData()
        const file = form.get('audio')
        if (!(file instanceof File)) {
          res.statusCode = 400
          res.end('Missing audio')
          return
        }
        const b64 = Buffer.from(await file.arrayBuffer()).toString('base64')
        const language = String(form.get('language') || '')
        const input: Record<string, unknown> = { audio: b64, task: 'transcribe' }
        if (language && language !== 'krio' && /^[a-z]{2}$/i.test(language)) input.language = language.toLowerCase()
        const upstream = await fetch(`${apiBase}/${sttModel}`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify(input),
        })
        if (!upstream.ok) {
          res.statusCode = 502
          res.end('Transcription failed')
          return
        }
        const data = await upstream.json() as { result?: { text?: string }; text?: string }
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ text: (data.result?.text || data.text || '').trim() }))
        return
      }

      res.statusCode = 404
      res.end('Not found')
    } catch (err) {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'ai-failed', message: err instanceof Error ? err.message : 'AI request failed' }))
    }
  }

  return {
    name: 'sabi-ai',
    configureServer(server) { server.middlewares.use(middleware as never) },
    configurePreviewServer(server) { server.middlewares.use(middleware as never) },
  }
}

export default defineConfig({
  plugins: [react(), localTts(), audioDbPlugin(), aiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
})
