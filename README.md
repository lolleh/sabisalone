# LangLearn

A language learning web application for Chinese, Spanish, Arabic, Swahili, Kenyan Swahili, Sierra Leone Mende, and Sierra Leone Krio with interactive flashcards, quizzes, and voice pronunciation — themed with Sierra Leone colors.

**Developed by [Vamba Lolleh](https://github.com/lolleh)**

## Features

- **280+ words** and **160+ sentences** per language (4100+ words and 2050+ sentences total)
- **Flashcards** with flip-to-reveal and voice pronunciation
- **Quizzes** with multiple choice and instant feedback
- **Progress tracking** with localStorage (no account needed)
- **Voice pronunciation** via Web Speech API (language-matched, male voice preferred) with a local espeak-ng fallback for languages your browser lacks voices for, and Meta MMS TTS for Mende
- **Sierra Leone theme** with green and blue color scheme

## Languages

| Language | Words | Sentences |
|----------|-------|-----------|
| Chinese  | 428   | 295       |
| Spanish  | 908   | 516       |
| Arabic   | 281   | 260       |
| Swahili  | 812   | 412       |
| Kenyan Swahili | 602 | 161   |
| Mende    | 458   | 243       |
| Krio     | 614   | 172       |

## Tech Stack

- **Vite 5** — Build tool
- **React 18** — UI framework
- **TypeScript** — Type safety
- **Tailwind CSS 3** — Styling
- **React Router** — Navigation
- **Web Speech API** — Voice pronunciation

## Getting Started

See [INSTALL.md](./INSTALL.md) for installation instructions.

## Acknowledgments

Mende pronunciation uses Meta's [MMS Mende TTS](https://huggingface.co/facebook/mms-tts-men) model (VITS, `facebook/mms-tts-men`), which is licensed under **CC-BY-NC-4.0** (non-commercial use with attribution). Mende course material was adapted from the Bunumbu Press *Mende Phrase Book*, the Peace Corps Sierra Leone *Mende Language Manual*, and published Mende wordlists.

## License


