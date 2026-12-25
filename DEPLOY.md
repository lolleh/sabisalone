# Deploying SabiSalone to Cloudflare

The app consists of a Vite-built React frontend (`dist/`) plus a Cloudflare Worker (`workers/index.ts`) that serves all `/api/*` routes. **All state lives in a single D1 database** (`sabitok-db`): metadata in relational tables and audio bytes in the `audio_blobs` table (D1 supports BLOBs up to 2 MB per row; the current curated/submission + generated TTS catalog is ~105 MB, well within the 500 MB free tier).

Local `npm run dev` still works unchanged: the Vite plugins in `vite.config.ts` provide the same API against files in `data/`.

## One-time Cloudflare setup

1. **Authenticate Wrangler**
   ```bash
   npx wrangler login
   ```
   If OAuth fails with a CSRF cookie error, use `npx wrangler login --device` instead. Alternatively set `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, D1: Edit, Account Settings: Read) and `CLOUDFLARE_ACCOUNT_ID`.

2. **Create the D1 database**
   ```bash
   npx wrangler d1 create sabitok-db
   ```
   Copy the printed `database_id` into `wrangler.toml` (already filled in for this project).

3. **Deploy the Worker once** so the `/api/admin/import-blob` endpoint is available for data import (the app is served at `https://sabisalone.lollehvambaa.workers.dev` after deploy; add a custom domain/route once the zone exists in your Cloudflare account):
   ```bash
   npm run build && npx wrangler deploy
   ```

4. **Set the admin password** (do not commit it)
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put ADMIN_USER   # optional, defaults to "admin"
   ```
   If you skip this, the initial admin credentials fall back to `admin` / `admin123` — change them immediately. Passwords are stored as salted PBKDF2-SHA256 hashes (20,000 iterations to stay inside the Workers Free 10 ms CPU budget; on Workers Paid you can raise `PBKDF2_ITERATIONS` in `workers/index.ts` — the iteration count is embedded in each hash so existing passwords keep working). Legacy SHA-256 hashes imported from `data/users.json` are upgraded on the user's next login.

5. **Apply the schema and import existing data**
   ```bash
   npx wrangler d1 migrations apply sabitok-db --remote
   SABISALONE_ADMIN_PASSWORD=... node scripts/migrate-data.mjs --remote
   ```
   This seeds users, curated audio entries, submissions, and uploads `data/audio/*` (plus generated `data/tts/*` if present) into `audio_blobs`. Pass the same `SABISALONE_ADMIN_PASSWORD` (and `SABISALONE_ADMIN_USER` if changed) used for the Worker secret — the migration script updates the imported `admin` row in D1 to that password so you can log in to the deployed admin panel. It is idempotent and can be re-run to upload more clips.

6. **Deploy**
   Push to GitHub: Cloudflare Workers Builds runs `npm run build` then `npx wrangler deploy` automatically. Or deploy manually with `npm run build && npx wrangler deploy`.

## Pronunciation / TTS

Cloudflare cannot run Python, PyTorch, or `espeak-ng`, so `/api/tts` serves **pre-generated WAV clips** stored in D1 (`tts/<lang>/<sha256>.wav`). Every word and sentence in the app is static, so the full catalog can be generated ahead of time:

```bash
# Prerequisites: python3 with .tts-pylibs (see INSTALL.md), espeak-ng for Krio
node scripts/generate-tts.mjs                                   # generates data/tts/<lang>/<hash>.wav
SABISALONE_ADMIN_PASSWORD=... node scripts/migrate-data.mjs --remote # imports data/tts/* into D1
```

- First run downloads the Meta MMS models (~145 MB each) into `.tts-cache/` and takes ~1–2 hours on CPU for all 2,065 clips; subsequent runs skip existing files.
- Re-run generation + migration whenever you add or change words/sentences.
- Playback order in `SpeakButton`: curated admin-approved recording → browser Web Speech voice → pre-generated `/api/tts` clip.

## Sabi AI (Workers AI)

The `/ai` chat page (text + voice) is powered by Cloudflare Workers AI via the `[ai] binding = "AI"` in `wrangler.toml` — no additional vendor account is required. Models are configured as Worker vars (`AI_CHAT_MODEL`, `AI_STT_MODEL`, `AI_TTS_MODEL`, `AI_TTS_SPEAKER`) so they can be swapped without changing code.

- **Deployed:** the binding works automatically; calls draw on your Cloudflare Workers AI daily free allowance. If the allowance is exhausted or the binding is missing, the chat page shows a friendly error and stays usable for text.
- **Local `npm run dev`:** Workers AI bindings do not run locally, so the Vite `sabi-ai` plugin forwards requests to the Cloudflare AI API using credentials in `.dev.vars` (gitignored):
  ```ini
  CLOUDFLARE_ACCOUNT_ID=your-account-id
  CLOUDFLARE_API_TOKEN=your-workers-ai-api-token
  ```
  Without these, `/api/ai/*` returns `503 ai-unavailable` and the rest of the app works unchanged.
- **Voice:** browser `SpeechRecognition` is used when available; browsers without it record audio and fall back to Whisper STT (`/api/ai/transcribe`). Replies are spoken via Aura-2 TTS (`/api/ai/tts`, cached by text hash in D1) with a browser `speechSynthesis` fallback.

## Verifying locally (Miniflare)

```bash
npx wrangler d1 migrations apply sabitok-db --local
npx wrangler dev --local --port 8787
node scripts/migrate-data.mjs --local
node scripts/smoke-test.mjs http://127.0.0.1:8787
```

## Storage layout (D1 `sabitok-db`)

| Data | Table | Key / Columns |
|---|---|---|
| Users & sessions | `users`, `sessions` | `id`, `username`, `password_hash`, `role`, `active`, `token`, `expires_at` |
| Curated/submission metadata | `audio_entries`, `audio_submissions` | `key = lang:kind:id`, `sid`, `file`, `mime`, ... |
| Curated & submitted audio bytes | `audio_blobs` | `key = audio/<filename>` |
| Pre-generated TTS WAVs | `audio_blobs` | `key = tts/<lang>/<sha256(lang:text)>.wav` |
| Cached Sabi AI reply audio | `audio_blobs` | `key = ai-tts/<speaker>/<sha256(text)>.mp3` |
