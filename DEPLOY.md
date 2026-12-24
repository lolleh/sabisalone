# Deploying SabiTok to Cloudflare

The app consists of a Vite-built React frontend (`dist/`) plus a Cloudflare Worker (`workers/index.ts`) that serves all `/api/*` routes, backed by **D1** (SQLite) and **R2** (audio blobs).

Local `npm run dev` still works unchanged: the Vite plugins in `vite.config.ts` provide the same API against files in `data/`.

## One-time Cloudflare setup

1. **Log in / provide an API token**
   - `npx wrangler login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in your environment (or in `.dev.vars`, which is gitignored). The token needs **Workers Scripts: Edit**, **D1: Edit**, **R2: Edit**, and **Account Settings: Read**.

2. **Create the D1 database and R2 bucket**
   ```bash
   npx wrangler d1 create sabitok-db
   npx wrangler r2 bucket create sabitok-audio
   ```
   Copy the `database_id` printed by `d1 create` into `wrangler.toml` (replace `REPLACE_WITH_D1_DATABASE_ID`).

3. **Apply the schema and import existing data**
   ```bash
   npx wrangler d1 migrations apply sabitok-db --remote
   node scripts/migrate-data.mjs --remote
   ```
   This seeds users, curated audio entries, submissions, and uploads `data/audio/*` to R2. It is idempotent and can be re-run.

4. **Set the admin password** (do not commit it)
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put ADMIN_USER   # optional, defaults to "admin"
   ```
   If you skip this, the initial admin credentials fall back to `admin` / `admin123` — change them immediately. Passwords are stored as salted PBKDF2-SHA256 hashes (20,000 iterations to stay inside the Workers Free 10 ms CPU budget; on Workers Paid you can raise `PBKDF2_ITERATIONS` in `workers/index.ts` — the iteration count is embedded in each hash so existing passwords keep working). Legacy SHA-256 hashes imported from `data/users.json` are upgraded on the user's next login.

5. **Deploy**
   - Push to GitHub: Cloudflare Workers Builds runs `npm run build` then `npx wrangler deploy` automatically.
   - Or deploy manually: `npm run build && npx wrangler deploy`.

## Pronunciation / TTS

Cloudflare cannot run Python, PyTorch, or `espeak-ng`, so `/api/tts` serves **pre-generated WAV clips** from R2 (`tts/<lang>/<sha256>.wav`). Every word and sentence in the app is static, so the full catalog can be generated ahead of time:

```bash
# Prerequisites: python3 with .tts-pylibs (see INSTALL.md), espeak-ng for Krio
node scripts/generate-tts.mjs            # generates data/tts/<lang>/<hash>.wav
node scripts/migrate-data.mjs --remote   # uploads data/tts/* to R2 (and re-seeds D1)
```

- First run downloads the Meta MMS models (~145 MB each) into `.tts-cache/` and takes ~1–2 hours on CPU for all 2,065 clips; subsequent runs skip existing files.
- Re-run generation + migration whenever you add or change words/sentences.
- Playback order in `SpeakButton`: curated admin-approved recording → browser Web Speech voice → pre-generated `/api/tts` clip.

## Verifying locally (Miniflare)

```bash
npx wrangler d1 migrations apply sabitok-db --local
node scripts/migrate-data.mjs --local --skip-tts
npx wrangler dev --local
```

## Storage layout

| Data | Location | Key / Table |
|---|---|---|
| Users & sessions | D1 `sabitok-db` | `users`, `sessions` |
| Curated/submission metadata | D1 `sabitok-db` | `audio_entries`, `audio_submissions` |
| Curated & submitted audio | R2 `sabitok-audio` | `audio/<filename>` |
| Pre-generated TTS WAVs | R2 `sabitok-audio` | `tts/<lang>/<sha256(lang:text)>.wav` |
