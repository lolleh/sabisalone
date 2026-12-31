import { useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { getLanguage } from "@/data"
import { recordAnswer, recordSession } from "@/lib/storage"
import Quiz from "@/components/Quiz"

export default function QuizPage() {
  const { slug } = useParams<{ slug: string }>()
  const lang = slug ? getLanguage(slug) : undefined
  const [done, setDone] = useState(false)
  const [score, setScore] = useState(0)

  const words = useMemo(() => {
    if (!lang) return []
    return [...lang.words].sort(() => Math.random() - 0.5).slice(0, 10)
  }, [lang])

  if (!lang || !slug) return <p className="px-5 py-16 text-center text-sm text-st-muted">Language not found</p>

  const handleComplete = (correct: number, total: number) => {
    for (const w of words.slice(0, total)) {
      recordAnswer(w.id, true)
    }
    recordSession(slug, total, correct)
    setScore(correct)
    setDone(true)
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-5 px-5 py-16 text-center">
        <p className="text-2xl font-extrabold text-st-green">Quiz Complete!</p>
        <p className="text-sm font-semibold text-st-muted">{score} / {words.length} correct</p>
        <Link to={`/language/${slug}`} className="rounded-xl bg-st-green px-6 py-3 text-sm font-bold text-st-cream">
          Back to Language
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 px-5 py-8">
      <Link to={`/language/${slug}`} className="self-start text-xs font-bold text-st-green">&larr; Back</Link>
      <Quiz words={words} lang={slug} onComplete={handleComplete} />
    </div>
  )
}
