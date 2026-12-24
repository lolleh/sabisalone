#!/usr/bin/env node
// Pre-generate WAV clips for every word/sentence in src/data/*.ts.
// The Worker serves these from R2 at /api/tts?lang=...&text=... (no runtime GPU needed).
//
// Usage:
//   node scripts/generate-tts.mjs              # skip clips that already exist
//   node scripts/generate-tts.mjs --force      # regenerate everything
//   node scripts/generate-tts.mjs --lang mende # only one language
//
// Requires: python3 with .tts-pylibs (torch/transformers) for MMS languages,
//           espeak-ng for Krio.

import { createHash } from 'crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { join } from 'path'
import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import ts from 'typescript'

const execFileAsync = promisify(execFile)
const ROOT = process.cwd()
const DATA_DIR = join(ROOT, 'src', 'data')
const OUT_DIR = join(ROOT, 'data', 'tts')
const FORCE = process.argv.includes('--force')
const ONLY_LANG = (() => {
  const i = process.argv.indexOf('--lang')
  return i >= 0 ? process.argv[i + 1] : null
})()

const MMS = {
  mende:    { code: 'men', port: 5191 },
  temne:    { code: 'tem', port: 5192 },
  fullah:   { code: 'ful', port: 5193 },
  limba:    { code: 'lia', port: 5194 },
  kono:     { code: 'kno', port: 5195 },
  kissi:    { code: 'kss', port: 5196 },
  kuranko:  { code: 'knk', port: 5197 },
  mandingo: { code: 'mnk', port: 5198 },
}

function cleanText(lang, text) {
  const mapped = lang === 'krio'
    ? text.replace(/[ɛè]/g, 'e').replace(/[ɔò]/g, 'o')
    : text
  return mapped.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 300)
}

function clipHash(lang, clean) {
  return createHash('sha256').update(`${lang}:${clean}`).digest('hex')
}

function parseLanguageFile(file) {
  const source = readFileSync(file, 'utf8')
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const texts = new Set()
  for (const stmt of ast.statements) {
    if (!ts.isVariableStatement(stmt)) continue
    for (const decl of stmt.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || !decl.initializer || !ts.isArrayLiteralExpression(decl.initializer)) continue
      for (const elem of decl.initializer.elements) {
        if (!ts.isObjectLiteralExpression(elem)) continue
        let target = null
        for (const prop of elem.properties) {
          if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name) && prop.name.text === 'target'
              && ts.isStringLiteral(prop.initializer)) {
            target = prop.initializer.text
          }
        }
        if (target) texts.add(target)
      }
    }
  }
  return [...texts]
}

function collectItems() {
  const byLang = {}
  for (const name of readdirSync(DATA_DIR)) {
    if (!name.endsWith('.ts') || name === 'index.ts') continue
    const lang = name.replace(/\.ts$/, '')
    if (ONLY_LANG && lang !== ONLY_LANG) continue
    if (!(lang in MMS) && lang !== 'krio') continue
    byLang[lang] = parseLanguageFile(join(DATA_DIR, name)).map((text) => ({
      text,
      clean: cleanText(lang, text),
      hash: clipHash(lang, cleanText(lang, text)),
    }))
  }
  return byLang
}

async function waitForHealth(port, timeoutMs = 600_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(1000) })
      if (res.ok) return
    } catch { /* still starting / downloading model */ }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`MMS TTS service on port ${port} did not become ready`)
}

async function synthesizeKrio(text, outFile) {
  await execFileAsync('espeak-ng', ['-v', 'en-gb', '-s', '135', '-p', '45', '-w', outFile, '--', text], { timeout: 15000 })
}

async function startMms(lang) {
  const cfg = MMS[lang]
  const child = spawn('python3', [join(ROOT, 'scripts', 'tts_mms.py')], {
    cwd: ROOT,
    env: {
      ...process.env,
      MMS_TTS_PORT: String(cfg.port),
      MMS_TTS_MODEL: `facebook/mms-tts-${cfg.code}`,
      MMS_TTS_MODEL_DIR: join(ROOT, '.tts-cache', `mms-tts-${cfg.code}`),
      MMS_TTS_LANG: lang,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stderr.on('data', (d) => process.stderr.write(`[${lang}] ${d}`))
  await waitForHealth(cfg.port)
  return child
}

async function synthesizeMms(cfg, text, timeoutMs = 60_000) {
  const res = await fetch(`http://127.0.0.1:${cfg.port}/synthesize?text=${encodeURIComponent(text)}`, {
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`MMS synthesis failed for "${text}" (${res.status})`)
  return Buffer.from(await res.arrayBuffer())
}

async function main() {
  const byLang = collectItems()
  if (process.argv.includes('--count')) {
    for (const [lang, items] of Object.entries(byLang)) console.log(`${lang}: ${items.length} unique texts`)
    console.log(`total: ${Object.values(byLang).reduce((n, items) => n + items.length, 0)}`)
    return
  }
  const langs = Object.keys(byLang)
  if (!langs.length) {
    console.error('No matching languages found in src/data')
    process.exit(1)
  }
  mkdirSync(OUT_DIR, { recursive: true })

  for (const lang of langs) {
    const items = byLang[lang]
    const langDir = join(OUT_DIR, lang)
    mkdirSync(langDir, { recursive: true })
    const pending = items.filter((it) => FORCE || !existsSync(join(langDir, `${it.hash}.wav`)) || statSync(join(langDir, `${it.hash}.wav`)).size === 0)
    console.log(`\n[${lang}] ${pending.length}/${items.length} clips to generate`)
    if (!pending.length) continue

    let mmsChild = null
    try {
      if (lang !== 'krio') {
        console.log(`  starting MMS service (first run downloads ~145 MB model)...`)
        mmsChild = await startMms(lang)
      }
      let done = 0
      let failed = 0
      for (let idx = 0; idx < pending.length; idx++) {
        const it = pending[idx]
        const outFile = join(langDir, `${it.hash}.wav`)
        try {
          if (lang === 'krio') {
            await synthesizeKrio(it.clean, outFile)
          } else {
            // First call loads the model (downloads ~145 MB on first run); give it 5 min
            // and retry a transient fetch failure before giving up on this language.
            const attempts = idx === 0 ? 3 : 1
            for (let attempt = 1; attempt <= attempts; attempt++) {
              try {
                writeFileSync(outFile, await synthesizeMms(MMS[lang], it.clean, idx === 0 ? 300_000 : 60_000))
                break
              } catch (err) {
                if (attempt === attempts) throw err
                console.error(`  retrying first ${lang} clip (${err.message})`)
                await new Promise((r) => setTimeout(r, 3000 * attempt))
              }
            }
          }
          done++
        } catch (err) {
          failed++
          console.error(`  ! "${it.text}": ${err.message}`)
          // If the very first clip failed, the model couldn't be loaded (network/cache issue);
          // don't spend minutes timing out on every remaining clip of this language.
          if (idx === 0 && lang !== 'krio') {
            console.error(`  skipping ${lang}: model unavailable. Re-run this script when Hugging Face is reachable.`)
            break
          }
        }
        if ((done + failed) % 25 === 0 || done + failed === pending.length) {
          console.log(`  ${done + failed}/${pending.length} (${failed} failed)`)
        }
      }
    } finally {
      mmsChild?.kill('SIGTERM')
    }
  }
  console.log('\nDone. Run `SABISALONE_ADMIN_PASSWORD=... node scripts/migrate-data.mjs --remote` to import clips into D1.')
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
