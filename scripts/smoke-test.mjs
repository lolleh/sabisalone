#!/usr/bin/env node
// Smoke test the deployed/local Cloudflare Worker API.
// Usage: node scripts/smoke-test.mjs [baseUrl]   (default: http://127.0.0.1:8787)

import { readFileSync } from 'fs'
import { join } from 'path'

const base = process.argv[2] || 'http://127.0.0.1:8787'
const adminUser = process.env.SABISALONE_ADMIN_USER || process.env.SABITOK_ADMIN_USER || 'admin'
const adminPass = process.env.SABISALONE_ADMIN_PASSWORD || process.env.SABITOK_ADMIN_PASSWORD || 'admin123'

let cookie = ''
let failures = 0

async function req(path, opts = {}) {
  const res = await fetch(base + path, {
    ...opts,
    headers: { ...(cookie ? { Cookie: cookie } : {}), ...(opts.headers || {}) },
    redirect: 'manual',
  })
  const setCookie = res.headers.get('Set-Cookie')
  if (setCookie) cookie = setCookie.split(';')[0]
  return res
}

function check(name, cond, detail = '') {
  if (cond) console.log(`  ✓ ${name}`)
  else { failures++; console.error(`  ✗ ${name}${detail ? ' — ' + detail : ''}`) }
}

async function main() {
  console.log(`Testing ${base}`)
  let res = await req('/')
  check('SPA root returns HTML', res.status === 200 && (await res.text()).includes('<div id="root"'))

  res = await req('/api/admin/session')
  check('unauthenticated session', res.status === 200 && !(await res.json()).authenticated)

  res = await req('/api/audio-db?lang=krio')
  check('audio-db requires auth', res.status === 401)

  res = await req('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: adminUser, password: adminPass }),
  })
  const login = await res.json()
  check('admin login', res.status === 200 && login.user?.role === 'system_admin', JSON.stringify(login))

  res = await req('/api/admin/session')
  check('authenticated session', res.status === 200 && (await res.json()).authenticated)

  res = await req('/api/admin/users')
  const users = await res.json()
  check('list users', res.status === 200 && Array.isArray(users.users) && users.users.length >= 1)

  res = await req('/api/audio-db?lang=krio')
  const db = await res.json()
  check('audio-db entries + submissions', res.status === 200 && Array.isArray(db.entries) && Array.isArray(db.submissions),
    `entries=${db.entries?.length} subs=${db.submissions?.length}`)

  const first = db.entries?.[0]
  if (first) {
    res = await req(`/api/audio/resolve?lang=${first.lang}&id=${first.id}&kind=${first.kind}`)
    const buf = await res.arrayBuffer()
    check('resolve curated audio from D1', res.status === 200 && buf.byteLength > 0, `status=${res.status}`)
  }

  // Upload a submission using a tiny generated WAV
  const samplePath = join(process.cwd(), 'data', 'tts', 'krio')
  let sampleWav = null
  try {
    const { readdirSync } = await import('fs')
    const wav = readdirSync(samplePath).find((f) => f.endsWith('.wav'))
    if (wav) sampleWav = readFileSync(join(samplePath, wav))
  } catch { /* optional */ }
  if (sampleWav && first) {
    const audioBase64 = sampleWav.toString('base64')
    res = await req('/api/audio-db/submission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: 'krio', id: 'smoke-test', kind: 'word', text: 'Smoke', audioBase64, mime: 'audio/wav' }),
    })
    const sub = await res.json()
    check('create audio submission', res.status === 200 && !!sub.submission?.sid, JSON.stringify(sub))
    if (sub.submission?.sid) {
      res = await req(`/api/audio/resolve-submission?lang=krio&id=smoke-test&kind=word&sid=${sub.submission.sid}`)
      check('resolve submission audio from D1', res.status === 200 && (await res.arrayBuffer()).byteLength > 0)
      res = await req('/api/audio-db/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: 'krio', id: 'smoke-test', kind: 'word', sid: sub.submission.sid }),
      })
      check('select submission as curated', res.status === 200 && !!(await res.json()).entry?.file)
      res = await req('/api/audio-db?lang=krio&id=smoke-test&kind=word', { method: 'DELETE' })
      check('delete curated entry', res.status === 200)
      res = await req(`/api/audio-db/submission?lang=krio&id=smoke-test&kind=word&sid=${sub.submission.sid}`, { method: 'DELETE' })
      check('delete submission', res.status === 200)
    }
  }

  res = await req('/api/tts?lang=krio&text=' + encodeURIComponent('Kushɛ'))
  const isWav = res.headers.get('content-type')?.includes('audio/wav')
  const wavBytes = res.status === 200 ? (await res.arrayBuffer()).byteLength : 0
  check('TTS clip (if generated)', res.status === 404 || (res.status === 200 && isWav && wavBytes > 0), `status=${res.status}`)

  res = await req('/api/admin/logout', { method: 'POST' })
  check('logout', res.status === 200)
  res = await req('/api/admin/users')
  check('users blocked after logout', res.status === 401)

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
  process.exit(failures ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
