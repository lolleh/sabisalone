# SabiSalone - Installation Guide

SabiSalone is a language learning web app for Sierra Leone languages (including Mende, Temne, Krio, Fullah, Limba, Kono, Kissi, Kuranko, and Mandingo) with flashcard, quiz, and voice pronunciation features. All progress is stored locally in your browser.

## Prerequisites

- **Node.js** version 18 or higher (includes `npm`)
- **Git** (optional, for cloning the repository)

### Verify Prerequisites

```bash
node --version   # Should show v18.x or higher
npm --version    # Should show 9.x or higher
```

## Linux Installation

### 1. Clone or Download

```bash
git clone https://github.com/lolleh/Sabi-Salone
cd Sabi-Salone
```

Or download and extract the ZIP file, then open a terminal in the extracted folder.

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

The app will be available at **http://localhost:5173/**.

### 4. Build for Production (optional)

```bash
npm run build
```

This creates a `dist/` folder with static files you can serve with any web server.

To preview the production build locally:

```bash
npm run preview
```

## Windows Installation

### 1. Install Node.js

1. Go to [nodejs.org](https://nodejs.org/)
2. Download the **LTS** version (18.x or later)
3. Run the installer — check "Add to PATH" during installation
4. Restart your terminal/command prompt

### 2. Clone or Download

Using Git Bash, PowerShell, or Command Prompt:

```bash
git clone https://github.com/lolleh/Sabi-Salone
cd Sabi-Salone
```

Or download and extract the ZIP file, then open a terminal (Command Prompt or PowerShell) in the extracted folder.

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

The app will be available at **http://localhost:5173/**.

### 5. Build for Production (optional)

```bash
npm run build
```

### Troubleshooting Windows

- **"npm is not recognized"** — Close and reopen your terminal after installing Node.js, or manually add Node.js to your system PATH.
- **Permission errors** — Do NOT use `sudo` on Windows. Run your terminal as Administrator if needed.
- **Long path errors** — Enable long paths in Windows: run `git config --system core.longpaths true` or extract the ZIP to a short path like `C:\projects\`.

## Running on a Server

### Using the Built Files (Static Hosting)

```bash
npm run build
```

Copy the `dist/` directory to your web server's root. Any static file server (Nginx, Apache, Caddy, etc.) can serve it.

### Using Node.js as a Server

For a simple Node.js production server, install `serve`:

```bash
npm install -g serve
serve -s dist -l 3000
```

Then access the app at **http://your-server-ip:3000/**.

## Voice Pronunciation

The app uses the browser's built-in **Web Speech API** for voice pronunciation — no external API keys or downloads needed. It picks a voice that actually speaks the selected language (preferring a male voice) rather than forcing one voice for every language.

When the browser has no voice for a language, the app falls back to a local speech endpoint (`/api/tts`) served by the Vite dev/preview server using **espeak-ng**. On Linux, install it with:

```bash
sudo apt install espeak-ng
```

Then restart `npm run dev` (or `npm run preview`). A static production build without the Vite server still uses the browser's Web Speech API only.

### Mende pronunciation (optional)

No browser or espeak-ng voice exists for Mende. The app uses Meta's MMS Mende TTS model (`facebook/mms-tts-men`, CC-BY-NC-4.0 — non-commercial use with attribution) through a local Python service started automatically by the Vite server. On Ubuntu:

```bash
sudo apt install python3-torch
python3 -m pip install --target .tts-pylibs "transformers<5" tokenizers safetensors regex
```

On the first Mende Listen click, `scripts/tts_mende.py` loads the 145 MB model from `.tts-cache/mms-tts-men` (downloading from Hugging Face if missing) and serves WAV audio on `127.0.0.1:5175`. CPU inference takes about 1–3 seconds per phrase, and results are cached.

### Temne pronunciation (optional)

No browser or espeak-ng voice exists for Temne. The app uses Meta's MMS Temne TTS model (`facebook/mms-tts-tem`, CC-BY-NC-4.0 — non-commercial use with attribution) through a local Python service started automatically by the Vite server. It uses the same Python dependencies as Mende above.

On the first Temne Listen click, `scripts/tts_temne.py` (or the generic `scripts/tts_mms.py`) loads the model from `.tts-cache/mms-tts-tem` (downloading from Hugging Face if missing) and serves WAV audio on `127.0.0.1:5177`. CPU inference takes about 1–3 seconds per phrase, and results are cached.

### Other local-language TTS (optional)

Starter support is also wired for Fullah (`ful`), Limba (`lia`), Kono (`kno`), Kissi (`kss`), Kuranko (`knk`), and Mandingo (`mnk`) via Meta MMS models through `scripts/tts_mms.py`. These use the same Python dependencies and are downloaded/cached on first use (non-commercial CC-BY-NC-4.0 model license).

If voice still doesn't work for a language:
1. Make sure your device has text-to-speech voices installed for that language
2. On **Windows**: Settings → Time & Language → Speech → Add voices
3. On **Linux**: Install `espeak-ng` (or speech-dispatcher and language packs)
4. On **macOS**: System Settings → Accessibility → Spoken Content → System Voice

## Tech Stack

- **Vite 6** — Build tool
- **React 18** — UI framework
- **TypeScript** — Type safety
- **Tailwind CSS 3** — Styling
- **React Router** — Navigation
- **Web Speech API** — Voice pronunciation
