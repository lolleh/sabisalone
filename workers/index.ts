/// <reference types="@cloudflare/workers-types" />

import { handleAiApi } from './ai'

export interface Env {
  ASSETS: Fetcher
  DB: D1Database
  AI?: Ai
  ADMIN_USER?: string
  ADMIN_PASSWORD?: string
  AI_CHAT_MODEL?: string
  AI_STT_MODEL?: string
  AI_TTS_MODEL?: string
  AI_TTS_SPEAKER?: string
}

type UserRole = 'system_admin' | 'audio_trainer'

type UserRow = {
  id: string
  username: string
  password_hash: string
  role: UserRole
  active: number
  created_at: string
  updated_at: string
}

type Session = {
  token: string
  userId: string
  username: string
  role: UserRole
  user: UserRow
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

const SESSION_TTL_MS = 12 * 60 * 60 * 1000
const MAX_AUDIO_BYTES = 20 * 1024 * 1024
// D1 maximum BLOB/row size is 2,000,000 bytes; leave headroom for metadata.
const MAX_BLOB_BYTES = 1_500_000
const MAX_JSON_BYTES = 64 * 1024

const MMS_LANGS = new Set([
  'mende', 'temne', 'fullah', 'limba', 'kono', 'kissi', 'kuranko', 'mandingo',
])

function json(payload: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
  })
}

// Capacitor can serve the bundled web app from https://localhost, so API audio
// requests may be cross-origin. Reflect the origin so credentials and audio
// blobs are readable from both the deployed site and the native shell.
function withCors(response: Response, request: Request): Response {
  const origin = request.headers.get('Origin')
  const headers = new Headers(response.headers)
  headers.set('Access-Control-Allow-Origin', origin || '*')
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  headers.set('Access-Control-Expose-Headers', 'Content-Type, Content-Length')
  if (origin) headers.set('Access-Control-Allow-Credentials', 'true')
  headers.set('Vary', 'Origin')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of (header || '').split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (!k) continue
    try {
      out[k] = decodeURIComponent(rest.join('=') || '')
    } catch {
      out[k] = rest.join('=') || ''
    }
  }
  return out
}

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    256,
  )
  return new Uint8Array(bits)
}

// Kept within the Workers Free 10 ms CPU budget (~4 ms for 20k iterations).
// On Workers Paid, raise PBKDF2_ITERATIONS and old hashes still verify because
// the iteration count is stored alongside the salt and digest.
const PBKDF2_ITERATIONS = 20_000

async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  const derived = await pbkdf2(password, salt, PBKDF2_ITERATIONS)
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(derived)}`
}

async function verifyPassword(password: string, stored: string): Promise<{ ok: boolean; needsUpgrade: boolean }> {
  if (stored.startsWith('pbkdf2$')) {
    const [, iterationsStr, saltHex, hashHex] = stored.split('$')
    const iterations = Number(iterationsStr)
    if (!iterations || !saltHex || !hashHex) return { ok: false, needsUpgrade: false }
    const salt = new Uint8Array(saltHex.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) || [])
    const derived = await pbkdf2(password, salt, iterations)
    return { ok: constantTimeEqual(toHex(derived), hashHex), needsUpgrade: false }
  }
  // Legacy plain SHA-256 hashes from the local data/users.json migration.
  return { ok: constantTimeEqual(await sha256Hex(password), stored), needsUpgrade: true }
}

function publicUser(u: UserRow) {
  return {
    id: u.id,
    username: u.username,
    role: u.role,
    active: u.active === 1,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  }
}

async function ensureAdminUser(env: Env): Promise<void> {
  const row = await env.DB.prepare('SELECT id FROM users WHERE role = ? LIMIT 1').bind('system_admin').first()
  if (row) return
  const now = new Date().toISOString()
  const username = env.ADMIN_USER || 'admin'
  const password = env.ADMIN_PASSWORD || 'admin123'
  await env.DB.prepare(
    'INSERT INTO users (id, username, password_hash, role, active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
  ).bind('usr_admin', username, await hashPassword(password), 'system_admin', now, now).run()
}

async function getSession(request: Request, env: Env): Promise<Session | null> {
  const token = parseCookies(request.headers.get('Cookie')).admin_session
  if (!token) return null
  const row = await env.DB.prepare(`
    SELECT s.token, s.expires_at, u.*
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).bind(token).first<UserRow & { token: string; expires_at: number }>()
  if (!row) return null
  if (row.expires_at < Date.now() || row.active !== 1) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run()
    return null
  }
  return {
    token: row.token,
    userId: row.id,
    username: row.username,
    role: row.role,
    user: row,
  }
}

async function requireAuth(request: Request, env: Env, roles?: UserRole[]): Promise<Session | Response> {
  const session = await getSession(request, env)
  if (!session) return json({ error: 'unauthorized' }, 401)
  if (roles && !roles.includes(session.role)) return json({ error: 'forbidden' }, 403)
  return session
}

function sessionCookie(token: string, request: Request, maxAge = 0): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `admin_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

async function readBody(request: Request, limit: number): Promise<Uint8Array> {
  const buf = await request.arrayBuffer()
  if (buf.byteLength > limit) throw new Error('body-too-large')
  return new Uint8Array(buf)
}

async function readJson(request: Request, limit = MAX_JSON_BYTES): Promise<Record<string, unknown>> {
  const raw = new TextDecoder().decode(await readBody(request, limit))
  return JSON.parse(raw || '{}') as Record<string, unknown>
}

function audioKey(lang: string, kind: string, id: string): string {
  return `${lang}:${kind}:${id}`
}

function safeName(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120)
}

function extForMime(mime: string): string {
  const m = mime.toLowerCase()
  if (m.includes('webm')) return 'webm'
  if (m.includes('ogg')) return 'ogg'
  if (m.includes('mp4') || m.includes('m4a')) return 'm4a'
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3'
  if (m.includes('wav') || m.includes('wave')) return 'wav'
  return 'bin'
}

function entryFromRow(row: Record<string, unknown>): AudioEntry {
  return {
    lang: String(row.lang),
    id: String(row.id),
    kind: row.kind === 'sentence' ? 'sentence' : 'word',
    text: String(row.text),
    file: String(row.file),
    mime: String(row.mime),
    updatedAt: String(row.updated_at),
    ...(row.selected_submission_id ? { selectedSubmissionId: String(row.selected_submission_id) } : {}),
  }
}

function submissionFromRow(row: Record<string, unknown>): AudioSubmission {
  return {
    sid: String(row.sid),
    lang: String(row.lang),
    id: String(row.id),
    kind: row.kind === 'sentence' ? 'sentence' : 'word',
    text: String(row.text),
    file: String(row.file),
    mime: String(row.mime),
    uploadedBy: String(row.uploaded_by),
    uploadedByName: String(row.uploaded_by_name),
    createdAt: String(row.created_at),
  }
}

// D1 returns BLOB columns as ArrayBuffer in production, but Miniflare's local
// RPC can surface them as array-like objects of byte values. Normalize both.
function blobToBytes(data: unknown): Uint8Array {
  if (data instanceof Uint8Array) return data
  if (data instanceof ArrayBuffer) return new Uint8Array(data)
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  if (data && typeof data === 'object' && 'length' in data && typeof (data as { length: unknown }).length === 'number') {
    return Uint8Array.from(data as ArrayLike<number>)
  }
  if (typeof data === 'string') return Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  return new Uint8Array(0)
}

async function getAudioBlob(env: Env, key: string): Promise<{ mime: string; data: Uint8Array } | null> {
  const row = await env.DB.prepare('SELECT mime, data FROM audio_blobs WHERE key = ?')
    .bind(key).first<{ mime: string; data: unknown }>()
  if (!row || !row.data) return null
  const bytes = blobToBytes(row.data)
  return bytes.length ? { mime: row.mime, data: bytes } : null
}

async function putAudioBlob(env: Env, key: string, data: Uint8Array | ArrayBuffer, mime: string): Promise<void> {
  if (data.byteLength > MAX_BLOB_BYTES) throw new Error('audio-too-large')
  const now = new Date().toISOString()
  await env.DB.prepare(`
    INSERT INTO audio_blobs (key, mime, data, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at
  `).bind(key, mime, data as ArrayBuffer, now).run()
}

async function deleteAudioBlob(env: Env, key: string): Promise<void> {
  await env.DB.prepare('DELETE FROM audio_blobs WHERE key = ?').bind(key).run()
}

async function serveAudioBlob(env: Env, key: string, fallbackMime: string, cacheControl: string): Promise<Response> {
  const blob = await getAudioBlob(env, key)
  if (!blob) return new Response('not-found', { status: 404 })
  const mime = blob.mime && blob.mime !== 'application/octet-stream'
    ? blob.mime
    : fallbackMime || blob.mime || 'application/octet-stream'
  return new Response(blob.data, {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Cache-Control': cacheControl,
    },
  })
}

async function upsertEntry(
  env: Env,
  key: string,
  entry: Omit<AudioEntry, 'updatedAt'> & { updatedAt?: string },
): Promise<AudioEntry> {
  const full: AudioEntry = { ...entry, updatedAt: entry.updatedAt || new Date().toISOString() }
  await env.DB.prepare(`
    INSERT INTO audio_entries (key, lang, id, kind, text, file, mime, updated_at, selected_submission_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      text = excluded.text,
      file = excluded.file,
      mime = excluded.mime,
      updated_at = excluded.updated_at,
      selected_submission_id = excluded.selected_submission_id
  `).bind(
    key, full.lang, full.id, full.kind, full.text, full.file, full.mime, full.updatedAt,
    full.selectedSubmissionId ?? null,
  ).run()
  return full
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname
  const method = request.method

  const aiResponse = await handleAiApi(request, env, url)
  if (aiResponse) return aiResponse

  // ---- Auth ----
  if (path === '/api/admin/login' && method === 'POST') {
    await ensureAdminUser(env)
    try {
      const payload = await readJson(request)
      const username = String(payload.username || '')
      const password = String(payload.password || '')
      const user = await env.DB.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE')
        .bind(username).first<UserRow>()
      if (!user) return json({ error: 'invalid-credentials' }, 401)
      const check = await verifyPassword(password, user.password_hash)
      if (!check.ok) return json({ error: 'invalid-credentials' }, 401)
      if (user.active !== 1) return json({ error: 'account-suspended' }, 403)
      if (check.needsUpgrade) {
        await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
          .bind(await hashPassword(password), new Date().toISOString(), user.id).run()
      }
      const token = randomHex(24)
      await env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
        .bind(token, user.id, Date.now() + SESSION_TTL_MS).run()
      return json({ ok: true, user: publicUser(user) }, 200, {
        'Set-Cookie': sessionCookie(token, request, SESSION_TTL_MS / 1000),
      })
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'bad-request' }, 400)
    }
  }

  if (path === '/api/admin/logout' && method === 'POST') {
    const token = parseCookies(request.headers.get('Cookie')).admin_session
    if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run()
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', request, 0) })
  }

  if (path === '/api/admin/session' && method === 'GET') {
    const session = await getSession(request, env)
    if (!session) return json({ authenticated: false, user: null })
    return json({ authenticated: true, user: publicUser(session.user) })
  }

  // ---- User management (system_admin only) ----
  if (path === '/api/admin/users' && method === 'GET') {
    const auth = await requireAuth(request, env, ['system_admin'])
    if (auth instanceof Response) return auth
    const { results } = await env.DB.prepare('SELECT * FROM users ORDER BY created_at').all<UserRow>()
    return json({ users: (results || []).map(publicUser) })
  }

  if (path === '/api/admin/users' && method === 'POST') {
    const auth = await requireAuth(request, env, ['system_admin'])
    if (auth instanceof Response) return auth
    try {
      const payload = await readJson(request)
      const username = String(payload.username || '').trim()
      const password = String(payload.password || '')
      const role = payload.role === 'audio_trainer' ? 'audio_trainer'
        : payload.role === 'system_admin' ? 'system_admin' : null
      if (!username || !password || !role) return json({ error: 'missing-fields' }, 400)
      if (password.length < 4) return json({ error: 'password-too-short' }, 400)
      const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE')
        .bind(username).first()
      if (existing) return json({ error: 'username-exists' }, 409)
      const now = new Date().toISOString()
      const user: UserRow = {
        id: `usr_${randomHex(6)}`,
        username,
        password_hash: await hashPassword(password),
        role,
        active: 1,
        created_at: now,
        updated_at: now,
      }
      await env.DB.prepare(
        'INSERT INTO users (id, username, password_hash, role, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).bind(user.id, user.username, user.password_hash, user.role, user.active, user.created_at, user.updated_at).run()
      return json({ ok: true, user: publicUser(user) })
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'bad-request' }, 400)
    }
  }

  if (path.startsWith('/api/admin/users/') && method === 'PATCH') {
    const auth = await requireAuth(request, env, ['system_admin'])
    if (auth instanceof Response) return auth
    const id = decodeURIComponent(path.split('/').pop() || '')
    try {
      const payload = await readJson(request)
      const { results } = await env.DB.prepare('SELECT * FROM users').all<UserRow>()
      const users = results || []
      const user = users.find((u) => u.id === id)
      if (!user) return json({ error: 'not-found' }, 404)

      let username = user.username
      let passwordHash = user.password_hash
      let role = user.role
      let active = user.active

      if (typeof payload.username === 'string' && payload.username.trim()) {
        username = payload.username.trim()
        if (users.some((u) => u.id !== id && u.username.toLowerCase() === username.toLowerCase())) {
          return json({ error: 'username-exists' }, 409)
        }
      }
      if (typeof payload.password === 'string' && payload.password) {
        if (payload.password.length < 4) return json({ error: 'password-too-short' }, 400)
        passwordHash = await hashPassword(payload.password)
      }
      if (payload.role === 'system_admin' || payload.role === 'audio_trainer') role = payload.role
      if (typeof payload.active === 'boolean') {
        const nextActive = payload.active ? 1 : 0
        if (!nextActive && role === 'system_admin') {
          const otherAdmins = users.filter((u) => u.id !== id && u.role === 'system_admin' && u.active === 1)
          if (otherAdmins.length === 0) return json({ error: 'cannot-suspend-last-admin' }, 400)
        }
        active = nextActive
      }
      const nextAdmins = users.filter((u) => (u.id === id ? role === 'system_admin' : u.role === 'system_admin') && (u.id === id ? active === 1 : u.active === 1))
      if (nextAdmins.length === 0) return json({ error: 'cannot-remove-last-admin' }, 400)

      const now = new Date().toISOString()
      await env.DB.prepare(
        'UPDATE users SET username = ?, password_hash = ?, role = ?, active = ?, updated_at = ? WHERE id = ?',
      ).bind(username, passwordHash, role, active, now, id).run()
      if (active === 0) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
      return json({ ok: true, user: publicUser({ ...user, username, password_hash: passwordHash, role, active, updated_at: now }) })
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'bad-request' }, 400)
    }
  }

  // ---- Blob import (used by scripts/migrate-data.mjs) ----
  if (path === '/api/admin/import-blob' && method === 'POST') {
    const auth = await requireAuth(request, env, ['system_admin'])
    if (auth instanceof Response) return auth
    try {
      const payload = await readJson(request, MAX_BLOB_BYTES * 2)
      const key = String(payload.key || '')
      const mime = String(payload.mime || 'application/octet-stream')
      const base64 = String(payload.dataBase64 || '')
      if (!key || !base64 || !/^(audio|tts)\/[a-zA-Z0-9._/-]+$/.test(key)) {
        return json({ error: 'invalid-fields' }, 400)
      }
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
      if (!bytes.length || bytes.byteLength > MAX_BLOB_BYTES) return json({ error: 'invalid-audio-size' }, 400)
      await putAudioBlob(env, key, bytes, mime)
      return json({ ok: true, key, bytes: bytes.byteLength })
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'import-failed' }, 400)
    }
  }

  // ---- Pre-generated TTS clips ----
  if (path === '/api/tts' && method === 'GET') {
    const lang = (url.searchParams.get('lang') || '').toLowerCase()
    const raw = (url.searchParams.get('text') || '').replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 300)
    // Match scripts/generate-tts.mjs: Krio ɛ/è → e and ɔ/ò → o.
    const text = lang === 'krio' ? raw.replace(/[ɛè]/g, 'e').replace(/[ɔò]/g, 'o') : raw
    if (!lang || !text || (!MMS_LANGS.has(lang) && lang !== 'krio')) {
      return json({ error: 'tts-unavailable' }, 400)
    }
    const hash = await sha256Hex(`${lang}:${text}`)
    return serveAudioBlob(env, `tts/${safeName(lang)}/${hash}.wav`, 'audio/wav', 'public, max-age=31536000, immutable')
  }

  // ---- Audio DB ----
  if (!path.startsWith('/api/audio')) return json({ error: 'not-found' }, 404)

  try {
    if (path === '/api/audio/resolve' && method === 'GET') {
      const key = audioKey(
        url.searchParams.get('lang') || '',
        url.searchParams.get('kind') || '',
        url.searchParams.get('id') || '',
      )
      const entry = await env.DB.prepare('SELECT * FROM audio_entries WHERE key = ?').bind(key).first<Record<string, unknown>>()
      if (!entry) return new Response('not-found', { status: 404 })
      return serveAudioBlob(env, `audio/${String(entry.file)}`, String(entry.mime), 'no-store')
    }

    if (path === '/api/audio/resolve-submission' && method === 'GET') {
      const auth = await requireAuth(request, env)
      if (auth instanceof Response) return auth
      const key = audioKey(
        url.searchParams.get('lang') || '',
        url.searchParams.get('kind') || '',
        url.searchParams.get('id') || '',
      )
      const sid = url.searchParams.get('sid') || ''
      const sub = await env.DB.prepare('SELECT * FROM audio_submissions WHERE key = ? AND sid = ?')
        .bind(key, sid).first<Record<string, unknown>>()
      if (!sub) return new Response('not-found', { status: 404 })
      return serveAudioBlob(env, `audio/${String(sub.file)}`, String(sub.mime), 'no-store')
    }

    if (path === '/api/audio-db' && method === 'GET') {
      const auth = await requireAuth(request, env)
      if (auth instanceof Response) return auth
      const lang = url.searchParams.get('lang') || ''
      const entryStmt = lang
        ? env.DB.prepare('SELECT * FROM audio_entries WHERE lang = ?').bind(lang)
        : env.DB.prepare('SELECT * FROM audio_entries')
      const subStmt = lang
        ? env.DB.prepare('SELECT * FROM audio_submissions WHERE lang = ?').bind(lang)
        : env.DB.prepare('SELECT * FROM audio_submissions')
      const [entriesRes, subsRes] = await Promise.all([entryStmt.all<Record<string, unknown>>(), subStmt.all<Record<string, unknown>>()])
      return json({
        entries: (entriesRes.results || []).map(entryFromRow),
        submissions: (subsRes.results || []).map(submissionFromRow),
      })
    }

    if (path === '/api/audio-db/submission' && method === 'POST') {
      const auth = await requireAuth(request, env)
      if (auth instanceof Response) return auth
      const payload = await readJson(request, MAX_AUDIO_BYTES * 2)
      const lang = String(payload.lang || '')
      const id = String(payload.id || '')
      const kind = payload.kind === 'sentence' ? 'sentence' : payload.kind === 'word' ? 'word' : ''
      const text = String(payload.text || '')
      const mime = String(payload.mime || 'audio/webm')
      const audioBase64 = String(payload.audioBase64 || '')
      if (!lang || !id || !kind || !audioBase64) return json({ error: 'missing-fields' }, 400)
      const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0))
      if (!bytes.length) return json({ error: 'empty-audio' }, 400)
      if (bytes.byteLength > MAX_BLOB_BYTES) return json({ error: 'audio-too-large' }, 400)

      const key = audioKey(lang, kind, id)
      const { results } = await env.DB.prepare('SELECT sid FROM audio_submissions WHERE key = ?').bind(key).all()
      if ((results || []).length >= 4) return json({ error: 'max-4-submissions' }, 400)

      const file = `sub__${safeName(lang)}__${safeName(kind)}__${safeName(id)}__${Date.now()}-${randomHex(3)}.${extForMime(mime)}`
      await putAudioBlob(env, `audio/${file}`, bytes, mime)
      const submission: AudioSubmission = {
        sid: `sub_${randomHex(6)}`,
        lang, id, kind, text, file, mime,
        uploadedBy: auth.userId,
        uploadedByName: auth.username,
        createdAt: new Date().toISOString(),
      }
      await env.DB.prepare(`
        INSERT INTO audio_submissions (sid, key, lang, id, kind, text, file, mime, uploaded_by, uploaded_by_name, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        submission.sid, key, submission.lang, submission.id, submission.kind, submission.text,
        submission.file, submission.mime, submission.uploadedBy, submission.uploadedByName, submission.createdAt,
      ).run()
      return json({ ok: true, submission })
    }

    if (path === '/api/audio-db/submission' && method === 'DELETE') {
      const auth = await requireAuth(request, env)
      if (auth instanceof Response) return auth
      const key = audioKey(
        url.searchParams.get('lang') || '',
        url.searchParams.get('kind') || '',
        url.searchParams.get('id') || '',
      )
      const sid = url.searchParams.get('sid') || ''
      const sub = await env.DB.prepare('SELECT * FROM audio_submissions WHERE key = ? AND sid = ?')
        .bind(key, sid).first<Record<string, unknown>>()
      if (!sub) return json({ error: 'submission-not-found' }, 404)
      const active = await env.DB.prepare('SELECT selected_submission_id FROM audio_entries WHERE key = ?')
        .bind(key).first<{ selected_submission_id: string | null }>()
      if (active?.selected_submission_id === sid) return json({ error: 'cannot-delete-active-submission' }, 400)
      if (auth.role !== 'system_admin' && String(sub.uploaded_by) !== auth.userId) {
        return json({ error: 'forbidden' }, 403)
      }
      await deleteAudioBlob(env, `audio/${String(sub.file)}`)
      await env.DB.prepare('DELETE FROM audio_submissions WHERE sid = ?').bind(sid).run()
      return json({ ok: true })
    }

    if (path === '/api/audio-db/select' && method === 'POST') {
      const auth = await requireAuth(request, env, ['system_admin'])
      if (auth instanceof Response) return auth
      const payload = await readJson(request)
      const lang = String(payload.lang || '')
      const id = String(payload.id || '')
      const kind = payload.kind === 'sentence' ? 'sentence' : payload.kind === 'word' ? 'word' : ''
      const sid = String(payload.sid || '')
      if (!lang || !id || !kind || !sid) return json({ error: 'missing-fields' }, 400)
      const key = audioKey(lang, kind, id)
      const sub = await env.DB.prepare('SELECT * FROM audio_submissions WHERE key = ? AND sid = ?')
        .bind(key, sid).first<Record<string, unknown>>()
      if (!sub) return json({ error: 'submission-not-found' }, 404)
      const source = await getAudioBlob(env, `audio/${String(sub.file)}`)
      if (!source) return json({ error: 'submission-file-missing' }, 404)

      const mime = String(sub.mime || 'audio/webm')
      const file = `${safeName(lang)}__${safeName(kind)}__${safeName(id)}__${Date.now()}-${randomHex(3)}.${extForMime(mime)}`
      await putAudioBlob(env, `audio/${file}`, source.data, mime)
      const prev = await env.DB.prepare('SELECT file FROM audio_entries WHERE key = ?')
        .bind(key).first<{ file: string }>()
      if (prev?.file) await deleteAudioBlob(env, `audio/${prev.file}`)
      const entry = await upsertEntry(env, key, {
        lang, id, kind, text: String(sub.text), file, mime, selectedSubmissionId: sid,
      })
      return json({ ok: true, entry })
    }

    if (path === '/api/audio-db' && method === 'POST') {
      const auth = await requireAuth(request, env, ['system_admin'])
      if (auth instanceof Response) return auth
      const payload = await readJson(request, MAX_AUDIO_BYTES * 2)
      const lang = String(payload.lang || '')
      const id = String(payload.id || '')
      const kind = payload.kind === 'sentence' ? 'sentence' : payload.kind === 'word' ? 'word' : ''
      const text = String(payload.text || '')
      const mime = String(payload.mime || 'audio/webm')
      const audioBase64 = String(payload.audioBase64 || '')
      if (!lang || !id || !kind || !audioBase64) return json({ error: 'missing-fields' }, 400)
      const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0))
      if (!bytes.length) return json({ error: 'empty-audio' }, 400)
      if (bytes.byteLength > MAX_BLOB_BYTES) return json({ error: 'audio-too-large' }, 400)

      const key = audioKey(lang, kind, id)
      const prev = await env.DB.prepare('SELECT file FROM audio_entries WHERE key = ?')
        .bind(key).first<{ file: string }>()
      if (prev?.file) await deleteAudioBlob(env, `audio/${prev.file}`)
      const file = `${safeName(lang)}__${safeName(kind)}__${safeName(id)}__${Date.now()}-${randomHex(3)}.${extForMime(mime)}`
      await putAudioBlob(env, `audio/${file}`, bytes, mime)
      const entry = await upsertEntry(env, key, { lang, id, kind, text, file, mime })
      return json({ ok: true, entry })
    }

    if (path === '/api/audio-db' && method === 'DELETE') {
      const auth = await requireAuth(request, env, ['system_admin'])
      if (auth instanceof Response) return auth
      const key = audioKey(
        url.searchParams.get('lang') || '',
        url.searchParams.get('kind') || '',
        url.searchParams.get('id') || '',
      )
      const prev = await env.DB.prepare('SELECT file FROM audio_entries WHERE key = ?')
        .bind(key).first<{ file: string }>()
      if (prev?.file) await deleteAudioBlob(env, `audio/${prev.file}`)
      await env.DB.prepare('DELETE FROM audio_entries WHERE key = ?').bind(key).run()
      return json({ ok: true })
    }

    return json({ error: 'not-found' }, 404)
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'audio-db-error' }, 500)
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') {
        return withCors(new Response(null, { status: 204 }), request)
      }
      return withCors(await handleApi(request, env, url), request)
    }
    const asset = await env.ASSETS.fetch(request)
    if (asset.status === 404) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request))
    }
    return asset
  },
}
