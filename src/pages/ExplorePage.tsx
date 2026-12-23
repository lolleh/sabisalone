import { useState } from "react"
import { Link } from "react-router-dom"
import { CategoryArt, HomeHeroArt, SabiLogo, type CategoryKind } from "@/components/Illustrations"

const categories: { name: string; desc: string; to: string; kind: CategoryKind }[] = [
  { name: "SabiLang", desc: "Learn Languages", to: "/languages", kind: "lang" },
  { name: "SabiCulture", desc: "Explore Traditions", to: "/culture", kind: "culture" },
  { name: "SabiHistory", desc: "Discover Origins", to: "/history", kind: "history" },
  { name: "SabiFood", desc: "Traditional Foods", to: "/food", kind: "food" },
  { name: "SabiQuiz", desc: "Test Your Knowledge", to: "/quiz", kind: "quiz" },
  { name: "SabiStories", desc: "Folktales & Stories", to: "/stories", kind: "stories" },
]

export default function Home() {
  const [q, setQ] = useState("")
  const filtered = categories.filter((c) =>
    `${c.name} ${c.desc}`.toLowerCase().includes(q.toLowerCase())
  )

  return (
    <div className="flex flex-col pb-3">
      {/* Brand + taglines */}
      <header className="flex flex-col items-center px-5 pb-6 pt-5 text-center">
        <SabiLogo className="scale-110" />
        <h1 className="mt-4 text-[15px] font-extrabold tracking-tight text-st-green">
          Know Your Roots. Speak Your Culture.
        </h1>
        <p className="mt-1.5 text-[11px] font-medium text-st-muted">
          Discover Sierra Leone. Celebrate Our Diversity.
        </p>
      </header>

      {/* Hero illustration */}
      <div className="h-[250px] overflow-hidden bg-[#F7E9D2]">
        <HomeHeroArt className="h-full w-full" preserveAspectRatio="xMidYMid slice" />
      </div>

      {/* Search */}
      <div className="px-5 pt-2.5">
        <label className="flex items-center gap-2 rounded-full border border-st-green/15 bg-white px-4 py-2 shadow-sm">
          <svg className="h-4 w-4 shrink-0 text-st-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="search for tribes, languages..."
            className="w-full bg-transparent text-[11px] font-medium text-st-ink outline-none placeholder:text-st-muted/70"
          />
        </label>
        <div className="mx-6 mt-1.5 h-1.5 rounded-full bg-st-green/90" />
      </div>

      {/* Explore Our Culture */}
      <section className="px-5 pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="st-section-title">Explore Our Culture</h2>
          <Link to="/explore" className="st-link">
            See All <span aria-hidden="true">&rsaquo;</span>
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {filtered.map((c) => (
            <Link
              key={c.name}
              to={c.to}
              className="flex flex-col items-center rounded-2xl border border-st-gold/20 bg-[#F9E9D0] px-1.5 pb-3 pt-3 text-center transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/70 p-1 shadow-sm">
                <CategoryArt kind={c.kind} className="h-14 w-14" />
              </div>
              <h3 className="mt-2 text-[11px] font-extrabold leading-tight text-st-green">{c.name}</h3>
              <p className="mt-0.5 text-[9px] font-medium leading-tight text-st-muted">{c.desc}</p>
            </Link>
          ))}
        </div>
        {filtered.length === 0 && (
          <p className="py-6 text-center text-xs text-st-muted">No modules match your search.</p>
        )}
      </section>

      {/* One Nation, Many Voices banner */}
      <section className="px-5 pt-4">
        <div className="relative overflow-hidden rounded-2xl bg-st-green px-4 py-4 text-st-cream shadow-md">
          <div className="relative z-10 max-w-[58%]">
            <p className="text-[15px] font-extrabold leading-tight">One Nation,</p>
            <p className="text-[15px] font-extrabold leading-tight text-st-gold">Many Voices.</p>
            <p className="mt-1 text-[8.5px] font-medium text-st-cream/75">The Beauty of Sierra Leone</p>
          </div>
          <svg viewBox="0 0 160 110" className="absolute -bottom-2 -right-2 h-[102px] w-[155px]" aria-hidden="true">
            <circle cx="110" cy="44" r="38" fill={ "#1EB53A" } />
            <path d="M72 44 Q110 10 148 44 Q110 78 72 44 Z" fill="#0072C6" />
            <circle cx="110" cy="44" r="14" fill="#F1AE1E" />
            <path d="M20 100 Q60 60 110 92 T170 88 L170 110 L20 110 Z" fill="#F1AE1E" />
            <path d="M110 16 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#FCF5EA" />
          </svg>
        </div>
      </section>
    </div>
  )
}
