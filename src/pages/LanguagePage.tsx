import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { getLanguage } from "@/data"
import { HighlightArt, SabiLogo, TribeHeroArt } from "@/components/Illustrations"
import SpeakButton from "@/components/SpeakButton"

type Tab = "Overview" | "Language" | "Traditions" | "History"
const TABS: Tab[] = ["Overview", "Language", "Traditions", "History"]

const TRIBE_INFO: Record<string, { name: string; region: string; traits: string; about: string }> = {
  mende: {
    name: "Mende",
    region: "Southern & Eastern Sierra Leone",
    traits: "Hardworking, artistic, peaceful",
    about: "The Mende are one of the largest ethnic groups in Sierra Leone. They are known for their rich culture, beautiful language and strong community values.",
  },
  temne: {
    name: "Temne",
    region: "Northern Sierra Leone",
    traits: "Resilient, hospitable, entrepreneurial",
    about: "The Temne are one of Sierra Leone's largest ethnic groups, with a rich heritage of farming, trade, music, and community life in the north.",
  },
  krio: {
    name: "Krio",
    region: "Freetown & Western Area",
    traits: "Resourceful, expressive, welcoming",
    about: "The Krio people trace their roots to freed slaves settled in Freetown. Their language and culture blend African, European, and Caribbean influences.",
  },
  fullah: {
    name: "Fullah",
    region: "Northern & Western Sierra Leone",
    traits: "Enterprise, scholarship, hospitality",
    about: "The Fullah are known across West Africa for their trading traditions, Islamic scholarship, and strong family ties.",
  },
  limba: {
    name: "Limba",
    region: "Northern Sierra Leone",
    traits: "Independent, creative, community-minded",
    about: "The Limba are among the earliest settlers of Sierra Leone, celebrated for their farming heritage, masks, and oral traditions.",
  },
  kono: {
    name: "Kono",
    region: "Eastern Sierra Leone",
    traits: "Skilled, cooperative, vibrant",
    about: "The Kono are renowned for diamond mining, agriculture, and lively music and dance traditions in the eastern part of the country.",
  },
  kissi: {
    name: "Kissi",
    region: "Eastern & Southern Sierra Leone",
    traits: "Artistic, industrious, warm",
    about: "The Kissi are known for their intricate crafts, rice farming, and rich storytelling traditions.",
  },
  kuranko: {
    name: "Kuranko",
    region: "Northern Sierra Leone",
    traits: "Disciplined, musical, resilient",
    about: "The Kuranko live in the northern savannah and are known for their distinctive music, oral history, and communal ceremonies.",
  },
  mandingo: {
    name: "Mandingo",
    region: "Northern & Eastern Sierra Leone",
    traits: "Traders, scholars, hospitable",
    about: "The Mandingo are part of a wide West African cultural family, known for commerce, griot storytelling, and Islamic learning.",
  },
}

export default function LanguagePage() {
  const { slug } = useParams<{ slug: string }>()
  const lang = slug ? getLanguage(slug) : undefined
  const [tab, setTab] = useState<Tab>("Overview")

  if (!lang || !slug) return <p className="px-5 py-16 text-center text-sm text-st-muted">Tribe not found</p>

  const info = TRIBE_INFO[slug] ?? {
    name: lang.name.replace(/\s*\(.*\)/, ""),
    region: "Sierra Leone",
    traits: "Rich heritage, warm community",
    about: `${lang.name} is one of Sierra Leone's vibrant ethnic groups, with a distinct language, traditions, and history worth discovering.`,
  }
  const displayName = info.name

  return (
    <div className="flex flex-col pb-4">
      {/* Dark header */}
      <div className="bg-st-green px-5 pb-8 pt-2">
        <div className="flex items-center justify-between">
          <Link to="/explore" aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-st-cream">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <SabiLogo light />
        </div>
      </div>

      {/* Cultural hero artwork */}
      <div className="h-[245px] overflow-hidden bg-[#F7E9D2]">
        <TribeHeroArt className="h-full w-full" preserveAspectRatio="xMidYMid slice" />
      </div>

      {/* Tribe title */}
      <div className="px-5 pt-3">
        <h1 className="text-[27px] font-extrabold leading-tight tracking-tight text-st-green">
          {displayName} People
        </h1>
        <p className="mt-0.5 text-[11px] font-bold text-st-gold">Our People. Our Culture.</p>
      </div>

      {/* Tabs */}
      <div className="mt-3 border-b border-st-green/10 px-4">
        <div className="flex gap-4 overflow-x-auto st-hide-scrollbar">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`relative shrink-0 pb-2.5 text-[11px] font-bold transition ${
                tab === t ? "text-st-green" : "text-st-muted"
              }`}
            >
              {t}
              {tab === t && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-st-gold" />}
            </button>
          ))}
        </div>
      </div>

      {tab === "Overview" && (
        <div className="px-5 pt-5">
          {/* About */}
          <section>
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-st-green">
              <span className="h-2.5 w-2.5 rounded-full bg-st-gold" />
              About the {displayName}
            </h2>
            <p className="mt-2.5 text-[11.5px] font-medium leading-[1.7] text-st-ink/80">
              {info.about}
            </p>
          </section>

          {/* Key Facts */}
          <section className="mt-5 rounded-2xl bg-[#F2F0D5] p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-[14px] font-extrabold text-st-green">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-st-green text-[10px] text-st-cream">✦</span>
              Key Facts
            </h2>
            <div className="mt-3 space-y-2 text-[11px] font-medium leading-snug text-st-ink/85">
              <p><span className="font-extrabold text-st-green">Language:</span> {displayName}</p>
              <p><span className="font-extrabold text-st-green">Region:</span> {info.region}</p>
              <p><span className="font-extrabold text-st-green">Notable Traits:</span> {info.traits}</p>
            </div>
          </section>

          {/* Culture Highlights */}
          <section className="mt-5">
            <h2 className="text-[14px] font-extrabold text-st-green">Culture Highlights</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {([
                { art: "music", label: "Traditional Music & Dance" },
                { art: "drumming", label: "Traditional Drumming" },
                { art: "attire", label: "Traditional Attire" },
              ] as const).map((h) => (
                <div key={h.label} className="flex flex-col rounded-xl bg-white p-1.5 shadow-sm">
                  <HighlightArt kind={h.art} className="h-14 w-full rounded-lg" />
                  <p className="mt-1.5 text-center text-[9px] font-bold leading-tight text-st-green">{h.label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Watch video button */}
          <button className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-st-green py-3 text-[12px] font-bold text-st-cream shadow-md transition hover:bg-st-green-2">
            <svg className="h-4 w-4 fill-st-gold" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            Watch a Cultural Video
          </button>
        </div>
      )}

      {tab === "Language" && (
        <div className="px-5 pt-5">
          <h2 className="text-[15px] font-extrabold text-st-green">{displayName} Language</h2>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-st-ink/75">
            Learn everyday words, phrases, and pronunciation with interactive flashcards and quizzes.
          </p>
          <div className="mt-4 flex gap-2.5">
            <Link to={`/language/${slug}/learn`} className="flex-1 rounded-xl bg-st-green py-3 text-center text-[12px] font-bold text-st-cream">
              Flashcards
            </Link>
            <Link to={`/language/${slug}/quiz`} className="flex-1 rounded-xl bg-st-gold py-3 text-center text-[12px] font-bold text-st-green">
              Quiz
            </Link>
          </div>

          <h3 className="mt-6 text-[13px] font-extrabold text-st-green">Vocabulary ({lang.words.length})</h3>
          <div className="mt-2 grid gap-2">
            {lang.words.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 shadow-sm">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-st-ink">{w.source}</p>
                  <p className="text-[12px] font-bold text-st-green">{w.target}</p>
                  {w.transliteration && <p className="text-[10px] italic text-st-muted">{w.transliteration}</p>}
                </div>
                <SpeakButton text={w.target} lang={slug} audioId={w.id} kind="word" />
              </div>
            ))}
          </div>

          {lang.sentences.length > 0 && (
            <>
              <h3 className="mt-6 text-[13px] font-extrabold text-st-green">Example Sentences ({lang.sentences.length})</h3>
              <div className="mt-2 grid gap-2">
                {lang.sentences.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 shadow-sm">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-st-ink">{s.source}</p>
                      <p className="text-[12px] font-bold text-st-green">{s.target}</p>
                      {s.transliteration && <p className="text-[10px] italic text-st-muted">{s.transliteration}</p>}
                    </div>
                    <SpeakButton text={s.target} lang={slug} audioId={s.id} kind="sentence" />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {(tab === "Traditions" || tab === "History") && (
        <div className="px-5 pt-5">
          <h2 className="text-[15px] font-extrabold text-st-green">{tab} of the {displayName}</h2>
          <p className="mt-2 text-[11.5px] leading-[1.7] text-st-ink/80">
            {tab === "Traditions"
              ? `Discover the music, dance, attire, and community ceremonies that celebrate ${displayName} heritage across Sierra Leone.`
              : `Explore the origins, migrations, and stories that shaped the ${displayName} people and their place in Sierra Leone's history.`}
          </p>
          <Link to={`/language/${slug}/learn`} className="mt-5 inline-flex rounded-xl bg-st-green px-5 py-2.5 text-[12px] font-bold text-st-cream">
            Start Learning &rarr;
          </Link>
        </div>
      )}
    </div>
  )
}
