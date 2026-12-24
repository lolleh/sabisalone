# SabiTok

A language learning web application for Sierra Leone languages, with interactive flashcards, quizzes, and voice pronunciation — themed with Sierra Leone colors.

**Developed by [Vamba Lolleh](https://github.com/lolleh)**

## Features

- **1,300+ words** and **550+ sentences** across 9 Sierra Leone languages
- **Flashcards** with flip-to-reveal and voice pronunciation
- **Quizzes** with multiple choice and instant feedback
- **Progress tracking** with localStorage (no account needed)
- **Voice pronunciation** via the Web Speech API (language-matched, male voice preferred) with a local espeak-ng fallback, and Meta MMS TTS for supported local languages
- **Sierra Leone theme** with green and blue color scheme

## Languages

| Language | Words | Sentences | Notes |
|----------|-------|-----------|-------|
| Mende (Mɛnde yia) | 458 | 243 | |
| Temne (KʌThemnɛ)  | 70  | 34  | Starter set |
| Krio              | 614 | 172 | |
| Fullah (Pular)    | 50  | 20  | Starter set |
| Limba             | 45  | 20  | Starter set |
| Kono              | 35  | 15  | Starter set |
| Kissi             | 35  | 15  | Starter set |
| Kuranko           | 40  | 15  | Starter set |
| Mandingo          | 50  | 20  | Starter set |

## Tech Stack

- **Vite 6** — Build tool
- **React 18** — UI framework
- **TypeScript** — Type safety
- **Tailwind CSS 3** — Styling
- **React Router** — Navigation
- **Web Speech API** — Voice pronunciation

## Getting Started

See [INSTALL.md](./INSTALL.md) for local installation instructions, and [DEPLOY.md](./DEPLOY.md) for Cloudflare deployment (Worker + D1 + R2).

## Cloudflare Deployment

The deployed app includes the full admin panel, audio uploads/reviews, and pre-generated pronunciation clips served by a Cloudflare Worker with D1 + R2. See [DEPLOY.md](./DEPLOY.md) for one-time resource setup, data migration, and TTS generation.

## Acknowledgments

Mende pronunciation uses Meta's [MMS Mende TTS](https://huggingface.co/facebook/mms-tts-men) model (VITS, `facebook/mms-tts-men`), which is licensed under **CC-BY-NC-4.0** (non-commercial use with attribution). Mende course material was adapted from the Bunumbu Press *Mende Phrase Book*, the Peace Corps Sierra Leone *Mende Language Manual*, and published Mende wordlists.

Temne pronunciation uses Meta's [MMS Temne TTS](https://huggingface.co/facebook/mms-tts-tem) model (VITS, `facebook/mms-tts-tem`), which is licensed under **CC-BY-NC-4.0** (non-commercial use with attribution). The initial Temne starter vocabulary/phrases were compiled from the Visit Sierra Leone Temne words & phrases page and the Peace Corps *Sierra Leone Temne Language Manual*.

Additional starter language packs (Fullah/Pular, Limba, Kono, Kissi, Kuranko, Mandingo) were added as initial starter sets and should be reviewed by native speakers for spelling, tone/orthography, and dialect accuracy. Where available, local pronunciation can use Meta MMS TTS models (`facebook/mms-tts-ful`, `facebook/mms-tts-lia`, `facebook/mms-tts-kno`, `facebook/mms-tts-kss`, `facebook/mms-tts-knk`, `facebook/mms-tts-mnk`) under **CC-BY-NC-4.0** (non-commercial use with attribution).

## License
