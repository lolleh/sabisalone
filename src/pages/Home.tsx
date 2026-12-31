import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { CategoryArt, SabiAiLogo, type CategoryKind } from "@/components/Illustrations"
import sabisaloneLogo from "@/assets/sabisalone-logo-wide.png"
import homeHero from "@/assets/home-hero.png"
import freetownCottonTree from "@/assets/hero-slides/freetown-cotton-tree.jpeg"
import kabala from "@/assets/hero-slides/Kabala.jpeg"
import kailahun from "@/assets/hero-slides/Kailahun.jpeg"
import kenema from "@/assets/hero-slides/Kenema.jpeg"
import kono from "@/assets/hero-slides/Kono.jpeg"
import makeni from "@/assets/hero-slides/Makeni.jpeg"
import mtcaLogo from "@/assets/mtca-logo.png"

type ModuleCard = {
  name: string
  line1: string
  line2: string
  to: string
  kind: CategoryKind
  bg: string
  text: string
}

const modules: ModuleCard[] = [
  { name: "SabiLang", line1: "Learn", line2: "Languages", to: "/languages", kind: "lang", bg: "bg-[#015327]", text: "text-white" },
  { name: "SabiCulture", line1: "Explore", line2: "Traditions", to: "/culture", kind: "culture", bg: "bg-[#F1AE1E]", text: "text-[#172820]" },
  { name: "SabiHistory", line1: "Discover", line2: "Our Past", to: "/history", kind: "history", bg: "bg-[#B62B1F]", text: "text-white" },
  { name: "SabiFood", line1: "Traditional", line2: "Dishes", to: "/food", kind: "food", bg: "bg-[#166B30]", text: "text-white" },
  { name: "SabiQuiz", line1: "Test Your", line2: "Knowledge", to: "/quiz", kind: "quiz", bg: "bg-[#F6B628]", text: "text-[#172820]" },
  { name: "SabiStories", line1: "Listen to", line2: "Folktales", to: "/stories", kind: "stories", bg: "bg-[#B62B1F]", text: "text-white" },
]

const heroSlides = [
  {
    src: homeHero,
    alt: "Every Tribe Has a Story. Explore the rich cultures of Sierra Leone. Start Learning",
    fit: "object-fill" as const,
    position: "object-center",
    baked: true,
    theme: null,
  },
  {
    src: freetownCottonTree,
    alt: "Freetown Cotton Tree, Sierra Leone",
    fit: "object-cover" as const,
    position: "object-center",
    baked: false,
    theme: {
      kicker: "text-[#F9D268]",
      title: "text-[#FCF5EA]",
      body: "text-[#F6E9C8]",
      button: "bg-[#F1AE1E] text-[#172820]",
      gradient: "from-[#0B3D1E]/80 via-[#0B3D1E]/38 to-black/10",
    },
  },
  {
    src: kabala,
    alt: "Kabala, Sierra Leone",
    fit: "object-cover" as const,
    position: "object-center",
    baked: false,
    theme: {
      kicker: "text-[#A8F0C2]",
      title: "text-[#F4FFF8]",
      body: "text-[#D8F5E3]",
      button: "bg-[#1EB53A] text-[#062112]",
      gradient: "from-[#062F1A]/78 via-[#062F1A]/35 to-black/10",
    },
  },
  {
    src: kailahun,
    alt: "Kailahun, Sierra Leone",
    fit: "object-cover" as const,
    position: "object-center",
    baked: false,
    theme: {
      kicker: "text-[#FFD7A3]",
      title: "text-[#FFF8EE]",
      body: "text-[#FCE8C8]",
      button: "bg-[#F28C28] text-[#2A1605]",
      gradient: "from-[#3A1E08]/74 via-[#3A1E08]/32 to-black/10",
    },
  },
  {
    src: kenema,
    alt: "Kenema, Sierra Leone",
    fit: "object-cover" as const,
    position: "object-center",
    baked: false,
    theme: {
      kicker: "text-[#FFD2C9]",
      title: "text-[#FFF7F5]",
      body: "text-[#FADDD7]",
      button: "bg-[#E85D4A] text-white",
      gradient: "from-[#4A120D]/74 via-[#4A120D]/32 to-black/10",
    },
  },
  {
    src: kono,
    alt: "Kono, Sierra Leone",
    fit: "object-cover" as const,
    position: "object-center",
    baked: false,
    theme: {
      kicker: "text-[#CFE7FF]",
      title: "text-[#F5FAFF]",
      body: "text-[#DCEEFF]",
      button: "bg-[#4DA3FF] text-[#08213A]",
      gradient: "from-[#0A2340]/76 via-[#0A2340]/34 to-black/10",
    },
  },
  {
    src: makeni,
    alt: "Makeni, Sierra Leone",
    fit: "object-cover" as const,
    position: "object-center",
    baked: false,
    theme: {
      kicker: "text-[#E7D4FF]",
      title: "text-[#FAF6FF]",
      body: "text-[#EBDDFF]",
      button: "bg-[#B07CFF] text-[#1F0A3A]",
      gradient: "from-[#2A1247]/74 via-[#2A1247]/32 to-black/10",
    },
  },
]

export default function Home() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [heroIndex, setHeroIndex] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroSlides.length)
    }, 6000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="flex h-full flex-col overflow-hidden bg-st-cream">
      {/* Top app bar */}
      <div className="flex h-[clamp(56px,9dvh,96px)] shrink-0 items-center bg-[#FCF5EA] px-4 sm:px-6">
        <div className="flex w-full items-center justify-between gap-3">
          <img src={sabisaloneLogo} alt="SabiSalone" className="h-[clamp(40px,6.5dvh,72px)] w-auto shrink-0 object-contain" />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const q = search.trim()
              if (q) navigate(`/languages?q=${encodeURIComponent(q)}`)
            }}
            className="flex min-w-0 max-w-[240px] flex-1 items-center gap-2 rounded-full border border-st-green/15 bg-white px-3 py-2 shadow-sm sm:max-w-sm"
          >
            <svg className="h-4 w-4 shrink-0 text-st-green/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m16.5 16.5 4 4" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              aria-label="Search tribes"
              className="w-full min-w-0 bg-transparent text-[clamp(11px,1.5dvh,15px)] font-semibold text-st-ink outline-none placeholder:text-st-muted/70"
            />
          </form>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col bg-st-cream">
        {/* Hero */}
        <Link to="/languages" className="relative mx-3 block h-[clamp(130px,23dvh,300px)] shrink-0 overflow-hidden rounded-[22px] bg-[#023E25] sm:mx-4">
          {heroSlides.map((slide, i) => (
            <img
              key={slide.alt}
              src={slide.src}
              alt={slide.alt}
              className={`absolute inset-0 h-full w-full ${slide.fit} ${slide.position} transition-opacity duration-700 ${i === heroIndex ? "opacity-100" : "opacity-0"}`}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
            />
          ))}
          {!heroSlides[heroIndex].baked && heroSlides[heroIndex].theme && (
            <>
              <div className={`absolute inset-0 bg-gradient-to-r ${heroSlides[heroIndex].theme.gradient}`} />
              <div className="relative z-10 flex h-full flex-col justify-center px-5 sm:px-8">
                <p className={`text-[clamp(9px,1.2dvh,13px)] font-extrabold uppercase tracking-[0.18em] ${heroSlides[heroIndex].theme.kicker}`}>SabiSalone</p>
                <h2 className={`mt-1 max-w-[260px] text-[clamp(20px,3.6dvh,50px)] font-extrabold leading-[1.05] tracking-tight sm:max-w-lg ${heroSlides[heroIndex].theme.title}`}>
                  Every Tribe
                  <br />
                  Has a Story
                </h2>
                <p className={`mt-1.5 max-w-[240px] text-[clamp(9px,1.4dvh,16px)] font-semibold leading-snug sm:mt-3 sm:max-w-md ${heroSlides[heroIndex].theme.body}`}>
                  Explore the rich cultures of Sierra Leone
                </p>
                <span className={`mt-3 inline-flex w-fit items-center rounded-full px-4 py-1.5 text-[clamp(10px,1.5dvh,15px)] font-extrabold shadow-sm sm:mt-5 sm:px-6 ${heroSlides[heroIndex].theme.button}`}>
                  Start Learning
                </span>
              </div>
            </>
          )}
          <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center gap-1.5 pb-2">
            {heroSlides.map((slide, i) => (
              <span
                key={slide.alt}
                className={`h-1.5 w-1.5 rounded-full transition-all ${i === heroIndex ? "w-3 bg-st-gold" : "bg-white/60"}`}
                aria-hidden="true"
              />
            ))}
          </div>
        </Link>

        {/* Featured AI tutor entry */}
        <Link
          to="/ai"
          className="mx-3 mt-1.5 flex h-[clamp(34px,5dvh,52px)] shrink-0 items-center justify-between rounded-xl bg-gradient-to-r from-[#023E25] to-[#0a5a32] px-4 text-st-cream shadow-sm sm:mx-4"
        >
          <span className="flex items-center gap-2 text-[clamp(11px,1.5dvh,16px)] font-extrabold">
            <SabiAiLogo className="h-[clamp(22px,3.5dvh,34px)] w-[clamp(22px,3.5dvh,34px)] shrink-0" />
            Ask Sabi AI
            <span className="font-semibold text-st-cream/75">· chat &amp; voice tutor</span>
          </span>
          <span className="text-[clamp(12px,1.8dvh,18px)] font-bold text-st-gold" aria-hidden="true">&rsaquo;</span>
        </Link>

        {/* Our Modules */}
        <section className="flex min-h-0 flex-1 flex-col px-3 pt-2 sm:px-4">
          <div className="mb-1.5 flex shrink-0 items-end justify-between pl-1 pr-1">
            <h2 className="text-[clamp(14px,2dvh,22px)] font-extrabold tracking-tight text-st-green">Our Modules</h2>
            <Link to="/explore" className="text-[clamp(11px,1.5dvh,15px)] font-bold text-st-green">
              See All <span aria-hidden="true">&rsaquo;</span>
            </Link>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-1.5 sm:grid-cols-3 sm:grid-rows-2 sm:gap-3">
            {modules.map((m) => (
              <Link
                key={m.name}
                to={m.to}
                className={`flex min-h-0 items-center gap-2 overflow-hidden rounded-2xl ${m.bg} ${m.text} px-3 py-1 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:flex-col sm:items-start sm:justify-center sm:gap-2 sm:px-4`}
              >
                <CategoryArt kind={m.kind} className="h-[clamp(46px,7.5dvh,84px)] w-[clamp(46px,7.5dvh,84px)] shrink-0" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[clamp(11px,1.6dvh,16px)] font-extrabold leading-tight">{m.name}</h3>
                  <p className="mt-0.5 text-[clamp(9px,1.2dvh,13px)] font-semibold leading-[1.15] opacity-90">
                    {m.line1}<br />{m.line2}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Beauty banner */}
        <section className="mx-3 mb-1.5 mt-1.5 flex h-[clamp(38px,5.5dvh,62px)] shrink-0 items-center justify-center gap-1 overflow-hidden rounded-2xl bg-[#FAE7BF] px-3">
          <img
            src={mtcaLogo}
            alt="Ministry of Tourism and Cultural Affairs logo"
            className="h-[clamp(28px,4.5dvh,48px)] w-auto shrink-0 object-contain"
          />
          <div className="min-w-0">
            <div className="flex items-center justify-center">
              <svg viewBox="0 0 300 40" className="h-[clamp(14px,2.2dvh,26px)] w-[clamp(140px,42vw,260px)]" aria-hidden="true">
                <circle cx="70" cy="20" r="14" fill="#015327" />
                <path d="M70 8 l2.4 6 6.8 0.7 -5.2 4.3 1.7 6.8 -5.7-3.6 -5.7 3.6 1.7-6.8 -5.2-4.3 6.8-0.7z" fill="#F1AE1E" />
                <path d="M130 34 Q155 8 180 34 Z" fill="#B62B1F" />
                <path d="M165 34 Q190 13 215 34 Z" fill="#0072C6" />
                <circle cx="235" cy="19" r="13" fill="#1EB53A" />
                <path d="M235 11v16M224 19h22" stroke="#FCF5EA" strokeWidth="2.2" />
              </svg>
            </div>
            <p className="text-center text-[clamp(8px,1.1dvh,12px)] font-extrabold leading-none text-st-green">The Beauty of Sierra Leone</p>
          </div>
        </section>
      </div>
    </div>
  )
}
