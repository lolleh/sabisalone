#!/usr/bin/env node
// Import local data/*.json and data/audio/* (plus generated data/tts/*) into
// the Cloudflare D1 database and R2 bucket configured in wrangler.toml.
//
// Usage:
//   node scripts/migrate-data.mjs --local
//   node scripts/migrate-data.mjs --remote   (requires `wrangler login` or CLOUDFLARE_API_TOKEN with D1/R2 access)
//
// Safe to re-run: D1 inserts use INSERT OR IGNORE and R2 overwrites the same keys.

import { readFileSync, readdirSync, existsSync, writeFileSync, rmSync } from 'fs'
import { join, relative } from 'path'
import { spawn } from 'child_process'

const ROOT = process.cwd()
const DATA_DIR = join(ROOT, 'data')
const BUCKET = 'sabitok-audio'
const DB = 'sabitok-db'
const target = process.argv.includes('--remote') ? '--remote' : '--local'

function runWrangler(args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['wrangler', ...args], {
      cwd: ROOT,
      stdio: opts.quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      env: process.env,
    })
    let err = ''
    child.stderr?.on('data', (d) => { err += d.toString() })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolve() : reject(new Error(`wrangler ${args.join(' ')} failed (${code}): ${err.slice(-800)}`)))
  })
}

function sqlStr(v) {
  return `'${String(v ?? '').replace(/'/g, "''")}'`
}

function sqlInt(v) {
  return v ? '1' : '0'
}

async function uploadFiles(dir, prefix) {
  if (!existsSync(dir)) return 0
  const entries = readdirSync(dir, { withFileTypes: true })
  const files = []
  for (const e of entries) {
    const full = join(dir, e.name)
    if (e.isDirectory()) {
      files.push(...readdirSync(full).map((name) => join(full, name)))
    } else if (e.isFile()) {
      files.push(full)
    }
  }
  let count = 0
  // Limit concurrency so wrangler stays responsive and doesn't hit rate limits.
  const queue = [...files]
  const concurrency = target === '--local' ? 2 : 6
  const workers = Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const file = queue.shift()
      const key = `${prefix}/${relative(dir, file).split('\\').join('/')}`
      const isWav = key.endsWith('.wav')
      const mime = isWav ? 'audio/wav' : undefined
      let lastErr = null
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await runWrangler([
            'r2', 'object', 'put', `${BUCKET}/${key}`,
            '--file', file, target,
            ...(mime ? ['--content-type', mime] : []),
          ], { quiet: true })
          lastErr = null
          break
        } catch (err) {
          lastErr = err
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
        }
      }
      if (lastErr) throw lastErr
      count++
      if (count % 25 === 0 || count === files.length) {
        console.log(`  uploaded ${count}/${files.length} (${prefix}/)`)
      }
    }
  })
  await Promise.all(workers)
  return count
}

async function execSqlStatements(statements) {
  const chunkSize = 60
  for (let i = 0; i < statements.length; i += chunkSize) {
    const chunk = statements.slice(i, i + chunkSize)
    const tmp = join('/tmp', `sabitok-migrate-${process.pid}-${i}.sql`)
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

async function main() {
  console.log(`Target: ${target === '--remote' ? 'Cloudflare (remote)' : 'local Miniflare'}`)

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

  console.log(`\n2. Inserting ${statements.length} D1 rows...`)
  await execSqlStatements(statements)

  if (process.argv.includes('--skip-r2')) {
    console.log('\n3. Skipping R2 upload (--skip-r2)')
  } else {
    console.log('\n3. Uploading curated/submission audio to R2...')
    console.log(`  uploaded ${await uploadFiles(join(DATA_DIR, 'audio'), 'audio')} files`)
  }

  if (!process.argv.includes('--skip-tts') && !process.argv.includes('--skip-r2') && existsSync(join(DATA_DIR, 'tts'))) {
    console.log('\n4. Uploading pre-generated TTS clips to R2...')
    console.log(`  uploaded ${await uploadFiles(join(DATA_DIR, 'tts'), 'tts')} files`)
  }

  console.log('\nDone.')
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
