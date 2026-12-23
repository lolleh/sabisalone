import { useState, useCallback } from "react"
import { Link, useParams } from "react-router-dom"
import { getLanguage } from "@/data"
import { recordAnswer, recordSession } from "@/lib/storage"
import Flashcard from "@/components/Flashcard"

export default function LearnPage() {
  const { slug } = useParams<{ slug: string }>()
  const lang = slug ? getLanguage(slug) : undefined
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [done, setDone] = useState(false)

  if (!lang || !slug) return <p className="px-5 py-16 text-center text-sm text-st-muted">Language not found</p>

  const words = [...lang.words].sort(() => Math.random() - 0.5)

  const handleAnswer = useCallback(
    (isCorrect: boolean) => {
      recordAnswer(words[index].id, isCorrect)
      const newCorrect = isCorrect ? correct + 1 : correct

      if (index + 1 >= words.length) {
        recordSession(slug, words.length, newCorrect)
        setCorrect(newCorrect)
        setDone(true)
      } else {
        setCorrect(newCorrect)
        setIndex((i) => i + 1)
      }
    },
    [index, words, correct, slug]
  )

  if (done) {
    return (
      <div className="flex flex-col items-center gap-5 px-5 py-16 text-center">
        <p className="text-2xl font-extrabold text-st-green">Session Complete!</p>
        <p className="text-sm font-semibold text-st-muted">{correct} / {words.length} correct</p>
        <div className="flex gap-3">
          <Link to={`/language/${slug}`} className="rounded-xl bg-st-green px-5 py-2.5 text-sm font-bold text-st-cream">
            Back to Language
          </Link>
          <button
            onClick={() => { setIndex(0); setCorrect(0); setDone(false) }}
            className="rounded-xl border-2 border-st-green px-5 py-2.5 text-sm font-bold text-st-green"
          >
            Review Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 px-5 py-8">
      <Link to={`/language/${slug}`} className="self-start text-xs font-bold text-st-green">&larr; Back</Link>
      <p className="text-xs font-semibold text-st-muted">{index + 1} / {words.length}</p>
      <Flashcard word={words[index]} lang={slug} onAnswer={handleAnswer} />
    </div>
  )
}
