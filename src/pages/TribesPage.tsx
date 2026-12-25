import { Link, useSearchParams } from "react-router-dom"
import { languages } from "@/data"
import { SabiLogo } from "@/components/Illustrations"
import mendeArt from "@/assets/tribes/Mende.png"
import temneArt from "@/assets/tribes/Temne.png"
import fullahArt from "@/assets/tribes/Fullah.png"
import limbaArt from "@/assets/tribes/Limba.png"
import konoArt from "@/assets/tribes/Kono.jpeg"
import mandingoArt from "@/assets/tribes/Mandingo.png"

const TRIBE_ART: Record<string, string> = {
  mende: mendeArt,
  temne: temneArt,
  fullah: fullahArt,
  limba: limbaArt,
  kono: konoArt,
  mandingo: mandingoArt,
}

export default function TribesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get("q") || "").trim()
  const filtered = query
    ? languages.filter((l) =>
        `${l.name} ${l.slug}`.toLowerCase().includes(query.toLowerCase()),
      )
    : languages

  return (
    <div className="flex flex-col pb-6">
      <div className="flex h-[102px] items-end bg-st-green px-9 pb-[18px]">
        <div className="flex w-full items-end justify-between">
          <Link to="/" aria-label="Home" className="flex items-center">
            <SabiLogo light imgClassName="h-16" />
          </Link>
        </div>
      </div>

      <div className="bg-st-cream px-4 pt-5">
        <h1 className="text-[22px] font-extrabold tracking-tight text-st-green">Explore Our Tribes</h1>
        <p className="mt-1 text-[11px] font-medium text-st-muted">
          Choose a language to begin your cultural journey.
        </p>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-st-green/15 bg-white px-3 py-2 shadow-sm">
          <svg className="h-4 w-4 shrink-0 text-st-green/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="m16.5 16.5 4 4" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const q = e.target.value
              if (q) setSearchParams({ q }, { replace: true })
              else setSearchParams({}, { replace: true })
            }}
            placeholder="Search tribes or languages..."
            aria-label="Search tribes or languages"
            className="w-full min-w-0 bg-transparent text-[11px] font-semibold text-st-ink outline-none placeholder:text-st-muted/70"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="text-[13px] font-bold text-st-green">No tribes found</p>
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="mt-2 text-[11px] font-bold text-st-gold underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {filtered.map((lang) => {
              const art = TRIBE_ART[lang.slug]
              return (
                <Link
                  key={lang.slug}
                  to={`/language/${lang.slug}`}
                  className="flex flex-col items-center rounded-2xl bg-white p-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="mt-1 flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full border-2 border-st-green/10 bg-[#F5EFE3] shadow-sm">
                    {art ? (
                      <img
                        src={art}
                        alt={`${lang.name} cultural emblem`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[30px] leading-none" aria-hidden="true">{lang.flag}</span>
                    )}
                  </div>
                  <h2 className="mt-2 px-0.5 text-center text-[11px] font-extrabold leading-tight text-st-green">{lang.name}</h2>
                  <span className="mt-1 px-0.5 text-[9px] font-bold text-st-gold">Explore &rarr;</span>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
