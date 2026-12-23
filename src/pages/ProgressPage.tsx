import { useEffect, useState } from "react"
import { languages } from "@/data"
import { getProgress, getLanguageStats } from "@/lib/storage"
import ProgressCard from "@/components/ProgressCard"

export default function ProgressPage() {
  const [stats, setStats] = useState<Record<string, ReturnType<typeof getLanguageStats>>>({})
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    const s: Record<string, ReturnType<typeof getLanguageStats>> = {}
    for (const lang of languages) {
      s[lang.slug] = getLanguageStats(lang.slug)
    }
    setStats(s)
    setStreak(getProgress().streak)
  }, [])

  const totalReviewed = Object.values(stats).reduce((sum, s) => sum + s.totalReviewed, 0)
  const totalCorrect = Object.values(stats).reduce((sum, s) => sum + s.totalCorrect, 0)
  const overallAccuracy = totalReviewed > 0 ? Math.round((totalCorrect / totalReviewed) * 100) : 0

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <h1 className="text-2xl font-extrabold text-st-green">Your Progress</h1>

      <div className="grid grid-cols-2 gap-3">
        <ProgressCard title="Total Reviews" value={totalReviewed} />
        <ProgressCard title="Overall Accuracy" value={`${overallAccuracy}%`} />
        <ProgressCard title="Day Streak" value={streak} subtitle="consecutive days" />
        <ProgressCard title="Languages" value={Object.keys(stats).length} />
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-extrabold text-st-green">Per-Language Breakdown</h2>
        <div className="grid gap-3">
          {languages.map((lang) => {
            const s = stats[lang.slug]
            if (!s) return null
            return (
              <div key={lang.slug} className="rounded-xl bg-st-cream p-3">
                <p className="text-sm font-extrabold text-st-green">{lang.flag} {lang.name}</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="flex justify-between"><span className="text-st-muted">Words Seen</span><span className="font-bold">{s.wordsLearned}</span></div>
                  <div className="flex justify-between"><span className="text-st-muted">Sessions</span><span className="font-bold">{s.sessions}</span></div>
                  <div className="flex justify-between"><span className="text-st-muted">Reviews</span><span className="font-bold">{s.totalReviewed}</span></div>
                  <div className="flex justify-between"><span className="text-st-muted">Accuracy</span><span className="font-bold">{s.accuracy}%</span></div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-extrabold text-st-green">Recent Activity</h2>
        {getProgress().sessions.length === 0 ? (
          <p className="text-xs text-st-muted">No sessions yet. Start learning!</p>
        ) : (
          <div className="space-y-2">
            {[...getProgress().sessions].reverse().slice(0, 10).map((s, i) => {
              const lang = languages.find((l) => l.slug === s.language)
              return (
                <div key={i} className="flex items-center justify-between rounded-lg bg-st-cream px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span>{lang?.flag || "?"}</span>
                    <span className="font-bold capitalize text-st-ink">{s.language}</span>
                    <span className="text-st-muted">{s.date}</span>
                  </div>
                  <span className="font-semibold text-st-green">{s.correct}/{s.wordsReviewed}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
