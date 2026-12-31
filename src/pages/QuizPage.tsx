import { useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { getLanguage } from "@/data"
import { recordAnswer, recordSession } from "@/lib/storage"
import Quiz, { type QuizAnswer } from "@/components/Quiz"

export default function QuizPage() {
  const { slug } = useParams<{ slug: string }>()
  const lang = slug ? getLanguage(slug) : undefined
  const [done, setDone] = useState(false)
  const [score, setScore] = useState(0)
  const [answers, setAnswers] = useState<QuizAnswer[]>([])
  const [quizKey, setQuizKey] = useState(0)

  const words = useMemo(() => {
    if (!lang) return []
    return [...lang.words].sort(() => Math.random() - 0.5).slice(0, 10)
  }, [lang, quizKey])

  if (!lang || !slug) return <p className="px-5 py-16 text-center text-sm text-st-muted">Language not found</p>

  const handleComplete = (correct: number, total: number, result: QuizAnswer[]) => {
    for (const a of result) {
      recordAnswer(a.word.id, a.correct)
    }
    recordSession(slug, total, correct)
    setScore(correct)
    setAnswers(result)
    setDone(true)
  }

  const restart = () => {
    setDone(false)
    setScore(0)
    setAnswers([])
    setQuizKey((k) => k + 1)
  }

  if (done) {
    const missed = answers.filter((a) => !a.correct)
    const passed = answers.filter((a) => a.correct)

    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-5 py-8">
        <div className="rounded-2xl border border-st-gold/20 bg-white p-5 text-center shadow-sm">
          <p className="text-2xl font-extrabold text-st-green">Quiz Complete!</p>
          <p className="mt-2 text-sm font-semibold text-st-muted">
            {score} / {answers.length} correct
          </p>
          <div className="mt-4 flex justify-center gap-3 text-xs font-bold">
            <span className="rounded-full bg-st-green-soft px-3 py-1 text-st-green">Correct: {passed.length}</span>
            <span className="rounded-full bg-red-50 px-3 py-1 text-st-red">Missed: {missed.length}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-st-gold/20 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-extrabold text-st-green">Question Summary</h2>
          <div className="mt-3 flex flex-col gap-3">
            {answers.map((a, i) => (
              <div
                key={`${a.word.id}-${i}`}
                className={`rounded-xl border px-3 py-3 ${a.correct ? "border-st-green/20 bg-st-green-soft/40" : "border-red-200 bg-red-50/60"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-bold text-st-ink">
                    <span className="mr-2 text-st-muted">{i + 1}.</span>
                    {a.word.source}
                  </p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${a.correct ? "bg-st-green text-white" : "bg-st-red text-white"}`}>
                    {a.correct ? "Correct" : "Missed"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-st-muted">
                  Correct answer: <span className="font-semibold text-st-green">{a.word.target}</span>
                  {a.word.transliteration ? <span className="text-st-muted"> ({a.word.transliteration})</span> : null}
                </p>
                {!a.correct && (
                  <p className="mt-1 text-xs text-st-muted">
                    Your answer: <span className="font-semibold text-st-red">{a.picked.target}</span>
                    {a.picked.transliteration ? <span className="text-st-muted"> ({a.picked.transliteration})</span> : null}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={restart} className="flex-1 rounded-xl border border-st-green px-4 py-3 text-center text-sm font-bold text-st-green">
            Try Again
          </button>
          <Link to={`/language/${slug}`} className="flex-1 rounded-xl bg-st-green px-4 py-3 text-center text-sm font-bold text-st-cream">
            Back to Language
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 px-5 py-8">
      <Link to={`/language/${slug}`} className="self-start text-xs font-bold text-st-green">&larr; Back</Link>
      <Quiz key={quizKey} words={words} lang={slug} onComplete={handleComplete} />
    </div>
  )
}
