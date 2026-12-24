#!/usr/bin/env node
// Import local data/*.json, data/audio/*, and generated data/tts/* into D1.
// Audio bytes are stored in the D1 `audio_blobs` table via the admin-only
// /api/admin/import-blob Worker endpoint (D1 max BLOB size is 2 MB).
//
// Usage:
//   node scripts/migrate-data.mjs --local                 # needs `npx wrangler dev --local` running
//   node scripts/migrate-data.mjs --remote                # uses https://sabisalone.lollehvambaa.workers.dev
//   node scripts/migrate-data.mjs --remote --skip-tts     # metadata + curated audio only
//   SABISALONE_ADMIN_PASSWORD=... node scripts/migrate-data.mjs --remote
//
// Safe to re-run: D1 metadata inserts use INSERT OR IGNORE and blobs overwrite the same keys.

import { readdirSync, readFileSync, existsSync, writeFileSync, rmSync } from 'fs'
import { join, relative } from 'path'
import { spawn } from 'child_process'

const ROOT = process.cwd()
const DATA_DIR = join(ROOT, 'data')
const DB = 'sabitok-db'
const target = process.argv.includes('--remote') ? '--remote' : '--local'
const remote = target === '--remote'
const base = (() => {
  const i = process.argv.indexOf('--url')
  return i >= 0 ? process.argv[i + 1].replace(/\/$/, '')
    : remote ? 'https://sabisalone.lollehvambaa.workers.dev' : 'http://127.0.0.1:8787'
})()
const adminUser = process.env.SABISALONE_ADMIN_USER || process.env.SABITOK_ADMIN_USER || 'admin'
const adminPass = process.env.SABISALONE_ADMIN_PASSWORD || process.env.SABITOK_ADMIN_PASSWORD || 'admin123'

function runWrangler(args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['wrangler', ...args], {
      cwd: ROOT,
      stdio: opts.quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      env: process.env,
    })
    let err = ''
    let out = ''
    child.stderr?.on('data', (d) => { err += d.toString() })
    child.stdout?.on('data', (d) => { out += d.toString() })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolve(out) : reject(new Error(`wrangler ${args.join(' ')} failed (${code}): ${err.slice(-800)}`)))
  })
}

async function getExistingBlobKeys() {
  const out = await runWrangler(['d1', 'execute', DB, target, '--json', '--command', 'SELECT key FROM audio_blobs'], { quiet: true })
  const parsed = JSON.parse(out)
  return new Set((parsed[0]?.results || []).map((r) => r.key))
}

function sqlStr(v) {
  return `'${String(v ?? '').replace(/'/g, "''")}'`
}

function sqlInt(v) {
  return v ? '1' : '0'
}

// Matches hashPassword() in workers/index.ts (WebCrypto PBKDF2-SHA256).
async function hashPassword(password) {
  const iterations = 20_000
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  )
  const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `pbkdf2$${iterations}$${hex(salt)}$${hex(new Uint8Array(bits))}`
}

function walkFiles(dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else if (entry.isFile()) out.push(full)
  }
  return out
}

async function execSqlStatements(statements) {
  const chunkSize = 60
  for (let i = 0; i < statements.length; i += chunkSize) {
    const chunk = statements.slice(i, i + chunkSize)
    const tmp = join('/tmp', `sabisalone-migrate-${process.pid}-${i}.sql`)
    writeFileSync(tmp, chunk.join('\n') + '\n', 'utf8')
    try {
      await runWrangler(['d1', 'execute', DB, target, '--file', tmp], { quiet: true })
    } finally {
      rmSync(tmp, { force: true })
    }
    console.log(`  inserted ${Math.min(i + chunkSize, statements.length)}/${statements.length} D1 rows`)
  }
}

function readJson(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

async function login() {
  const res = await fetch(`${base}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: adminUser, password: adminPass }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`admin login failed (${res.status}): ${JSON.stringify(data)}. Set SABISALONE_ADMIN_USER / SABISALONE_ADMIN_PASSWORD if you changed the defaults.`)
  return res.headers.get('Set-Cookie')?.split(';')[0] || ''
}

async function uploadBlobs(files, cookie, dirName, existingKeys, mimeByFile = new Map()) {
  const pending = files.filter((file) => {
    const key = `${dirName}/${relative(join(DATA_DIR, dirName), file).split('\\').join('/')}`
    return !existingKeys.has(key)
  })
  if (pending.length < files.length) {
    console.log(`  skipping ${files.length - pending.length} already-imported ${dirName}/ blobs`)
  }
  if (!pending.length) return 0
  const queue = [...pending]
  let count = 0
  const concurrency = remote ? 5 : 3
  const workers = Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const file = queue.shift()
      const key = `${dirName}/${relative(join(DATA_DIR, dirName), file).split('\\').join('/')}`
      const mime = key.endsWith('.wav') ? 'audio/wav' : mimeByFile.get(key) || undefined
      const body = JSON.stringify({
        key,
        mime,
        dataBase64: readFileSync(file).toString('base64'),
      })
      let lastErr = null
      for (let attempt = 0; attempt < 6; attempt++) {
        try {
          const res = await fetch(`${base}/api/admin/import-blob`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookie },
            body,
          })
          if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
          lastErr = null
          break
        } catch (err) {
          lastErr = err
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)))
        }
      }
      if (lastErr) throw new Error(`failed to import ${key}: ${lastErr.message}`)
      count++
      if (count % 50 === 0 || count === pending.length) {
        console.log(`  imported ${count}/${pending.length} (${dirName}/)`)
      }
    }
  })
  await Promise.all(workers)
  return count
}

async function main() {
  console.log(`Target: ${remote ? 'Cloudflare (remote)' : 'local Miniflare'} (D1 only)`)

  console.log('\n1. Applying D1 migrations...')
  await runWrangler(['d1', 'migrations', 'apply', DB, target])

  const statements = []

  const users = readJson(join(DATA_DIR, 'users.json'))
  if (users?.users) {
    for (const u of users.users) {
      statements.push(
        `INSERT OR IGNORE INTO users (id, username, password_hash, role, active, created_at, updated_at) VALUES ` +
        `(${sqlStr(u.id)}, ${sqlStr(u.username)}, ${sqlStr(u.passwordHash)}, ${sqlStr(u.role)}, ${sqlInt(u.active)}, ${sqlStr(u.createdAt)}, ${sqlStr(u.updatedAt)});`,
      )
    }
  }

  const audioDb = readJson(join(DATA_DIR, 'audio-db.json'))
  if (audioDb?.entries) {
    for (const [key, e] of Object.entries(audioDb.entries)) {
      statements.push(
        `INSERT OR IGNORE INTO audio_entries (key, lang, id, kind, text, file, mime, updated_at, selected_submission_id) VALUES ` +
        `(${sqlStr(key)}, ${sqlStr(e.lang)}, ${sqlStr(e.id)}, ${sqlStr(e.kind)}, ${sqlStr(e.text)}, ${sqlStr(e.file)}, ${sqlStr(e.mime)}, ${sqlStr(e.updatedAt)}, ${sqlStr(e.selectedSubmissionId)});`,
      )
    }
  }

  const subsDb = readJson(join(DATA_DIR, 'audio-submissions.json'))
  if (subsDb?.submissions) {
    for (const [key, list] of Object.entries(subsDb.submissions)) {
      for (const s of list) {
        statements.push(
          `INSERT OR IGNORE INTO audio_submissions (sid, key, lang, id, kind, text, file, mime, uploaded_by, uploaded_by_name, created_at) VALUES ` +
          `(${sqlStr(s.sid)}, ${sqlStr(key)}, ${sqlStr(s.lang)}, ${sqlStr(s.id)}, ${sqlStr(s.kind)}, ${sqlStr(s.text)}, ${sqlStr(s.file)}, ${sqlStr(s.mime)}, ${sqlStr(s.uploadedBy)}, ${sqlStr(s.uploadedByName)}, ${sqlStr(s.createdAt)});`,
        )
      }
    }
  }

  // data/users.json contains legacy SHA-256 hashes; if the deployment uses an
  // ADMIN_PASSWORD secret, align the imported admin account with that password.
  if (process.env.SABISALONE_ADMIN_PASSWORD || process.env.SABITOK_ADMIN_PASSWORD) {
    const hash = await hashPassword(process.env.SABISALONE_ADMIN_PASSWORD || process.env.SABITOK_ADMIN_PASSWORD)
    statements.push(
      `UPDATE users SET password_hash = ${sqlStr(hash)}, updated_at = ${sqlStr(new Date().toISOString())} ` +
      `WHERE username = ${sqlStr(adminUser)} COLLATE NOCASE;`,
    )
  }

  console.log(`\n2. Inserting ${statements.length} D1 metadata rows...`)
  await execSqlStatements(statements)

  if (process.argv.includes('--skip-blobs')) {
    console.log('\n3. Skipping audio blobs (--skip-blobs)')
    console.log('\nDone.')
    return
  }

  console.log(`\n3. Logging in to ${base} as ${adminUser}...`)
  const cookie = await login()
  const existingKeys = process.argv.includes('--force-blobs') ? new Set() : await getExistingBlobKeys()

  const mimeByFile = new Map()
  for (const e of Object.values(audioDb?.entries || {})) {
    if (e.file) mimeByFile.set(`audio/${e.file}`, e.mime)
  }
  for (const list of Object.values(subsDb?.submissions || {})) {
    for (const s of list) if (s.file) mimeByFile.set(`audio/${s.file}`, s.mime)
  }

  console.log('\n4. Importing curated/submission audio blobs into D1...')
  console.log(`  imported ${await uploadBlobs(walkFiles(join(DATA_DIR, 'audio')), cookie, 'audio', existingKeys, mimeByFile)} files`)

  if (!process.argv.includes('--skip-tts') && existsSync(join(DATA_DIR, 'tts'))) {
    console.log('\n5. Importing pre-generated TTS WAV blobs into D1...')
    console.log(`  imported ${await uploadBlobs(walkFiles(join(DATA_DIR, 'tts')), cookie, 'tts', existingKeys)} files`)
  }

  console.log('\nDone.')
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
