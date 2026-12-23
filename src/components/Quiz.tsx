import { useState, useEffect } from "react"
import type { Word } from "@/lib/types"
import SpeakButton from "./SpeakButton"

interface Props {
  words: Word[]
  lang: string
  onComplete: (correct: number, total: number) => void
}

export default function Quiz({ words, onComplete }: Props) {
  const [index, setIndex] = useState(0)
  const [options, setOptions] = useState<Word[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)

  const current = words[index]

  useEffect(() => {
    if (!current) return
    const others = words.filter((w) => w.id !== current.id).sort(() => Math.random() - 0.5).slice(0, 3)
    setOptions([current, ...others].sort(() => Math.random() - 0.5))
    setSelected(null)
  }, [index, current])

  if (done || !current) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <p className="text-2xl font-extrabold text-st-green">Quiz Complete!</p>
        <p className="text-base font-semibold text-st-muted">
          {score} / {words.length} correct
        </p>
        <button
          onClick={() => onComplete(score, words.length)}
          className="rounded-xl bg-st-green px-6 py-3 text-sm font-bold text-st-cream hover:bg-st-green-2"
        >
          Finish
        </button>
      </div>
    )
  }

  const handleSelect = (word: Word) => {
    if (selected) return
    setSelected(word.id)
    if (word.id === current.id) setScore((s) => s + 1)
  }

  const next = () => {
    if (index + 1 >= words.length) {
      setDone(true)
      onComplete(score, words.length)
    } else {
      setIndex((i) => i + 1)
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <p className="text-xs font-bold text-st-muted">
        {index + 1} / {words.length}
      </p>
      <p className="text-center text-xl font-extrabold text-st-green">What is "{current.source}"?</p>

      {selected && (
        <SpeakButton text={current.target} lang={lang} audioId={current.id} kind="word" />
      )}

      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        {options.map((opt) => {
          const isCorrect = opt.id === current.id
          const isSelected = selected === opt.id
          let cls = "rounded-xl border-2 p-4 text-center text-lg font-semibold transition cursor-pointer"
          if (isSelected) {
            cls += isCorrect ? " border-st-green bg-st-green-soft text-st-green" : " border-st-red bg-red-50 text-st-red"
          } else if (selected && isCorrect) {
            cls += " border-st-green bg-st-green-soft text-st-green"
          } else {
            cls += " border-st-gold/20 bg-white text-st-ink hover:border-st-green"
          }

          return (
            <button key={opt.id} onClick={() => handleSelect(opt)} className={cls}>
              <span className="text-lg">{opt.target}</span>
              {opt.transliteration && <p className="mt-1 text-[11px] text-st-muted">{opt.transliteration}</p>}
            </button>
          )
        })}
      </div>

      {selected && (
        <button onClick={next} className="rounded-xl bg-st-green px-8 py-2.5 text-sm font-bold text-st-cream hover:bg-st-green-2">
          {index + 1 >= words.length ? "Finish" : "Next"}
        </button>
      )}
    </div>
  )
}
