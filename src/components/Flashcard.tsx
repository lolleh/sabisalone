import { useState } from "react"
import type { Word } from "@/lib/types"
import SpeakButton from "./SpeakButton"

interface Props {
  word: Word
  lang: string
  onAnswer: (correct: boolean) => void
}

export default function Flashcard({ word, lang, onAnswer }: Props) {
  const [flipped, setFlipped] = useState(false)

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <button
        onClick={() => setFlipped(!flipped)}
        className="flex h-64 w-full max-w-[360px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-st-gold/40 bg-white p-6 shadow-lg transition-transform hover:scale-[1.02]"
      >
        {flipped ? (
          <div className="text-center">
            <p className="text-3xl font-extrabold text-st-green">{word.target}</p>
            {word.transliteration && (
              <p className="mt-2 text-sm italic text-st-muted">{word.transliteration}</p>
            )}
            <div className="mt-4 flex justify-center">
              <SpeakButton text={word.target} lang={lang} audioId={word.id} kind="word" />
            </div>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-3xl font-bold text-st-ink">{word.source}</p>
            <p className="mt-2 text-xs font-medium text-st-muted">Tap to reveal</p>
          </div>
        )}
      </button>

      {flipped && (
        <div className="flex gap-3">
          <button
            onClick={() => {
              setFlipped(false)
              onAnswer(false)
            }}
            className="rounded-xl bg-st-red px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
          >
            Still Learning
          </button>
          <button
            onClick={() => {
              setFlipped(false)
              onAnswer(true)
            }}
            className="rounded-xl bg-st-green px-5 py-2.5 text-sm font-bold text-st-cream transition hover:bg-st-green-2"
          >
            Got It
          </button>
        </div>
      )}
    </div>
  )
}
