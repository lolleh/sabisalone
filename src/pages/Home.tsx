import { Link } from "react-router-dom"
import { CategoryArt, ExploreHeroArt, type CategoryKind } from "@/components/Illustrations"
import sabisaloneLogo from "@/assets/sabisalone-logo-wide.png"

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

export default function Home() {
  return (
    <div className="flex h-full min-h-full flex-col overflow-hidden bg-st-cream">
      {/* Top app bar */}
      <div className="flex h-[80px] shrink-0 items-end bg-[#FCF5EA] px-8 pb-2">
        <div className="flex w-full items-end justify-between">
          <img src={sabisaloneLogo} alt="SabiSalone" className="h-16 w-auto object-contain" />
          <div className="flex items-center gap-3 pb-1">
            <span className="grid grid-cols-2 gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-st-green/50" />
              <span className="h-1.5 w-1.5 rounded-full bg-st-green/50" />
              <span className="h-1.5 w-1.5 rounded-full bg-st-green/50" />
              <span className="h-1.5 w-1.5 rounded-full bg-st-green/50" />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-st-gold text-st-green shadow-sm">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" />
              </svg>
            </span>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col bg-st-cream pt-1.5">
        {/* Hero */}
        <section className="relative mx-2.5 flex h-[172px] shrink-0 overflow-hidden rounded-[22px] bg-st-green text-st-cream shadow-lg">
          <div className="relative z-10 flex w-[64%] flex-col justify-start px-4 pt-3.5">
            <h1 className="text-[25px] font-extrabold leading-[1.12] tracking-tight">
              Every Tribe<br />Has a <span className="text-st-gold">Story.</span>
            </h1>
            <p className="mt-1.5 text-[10.5px] font-medium leading-[1.45] text-st-cream/90">
              Explore the rich cultures<br />of Sierra Leone.
            </p>
            <Link
              to="/languages"
              className="mt-2.5 flex h-7 w-[128px] items-center justify-center gap-2 rounded-lg bg-st-gold text-[10px] font-extrabold text-st-green shadow-sm transition hover:bg-[#F6B628]"
            >
              Start Learning <span aria-hidden="true">&rsaquo;</span>
            </Link>
          </div>
          <div className="absolute bottom-0 right-0 top-0 w-[42%] opacity-95">
            <ExploreHeroArt className="h-full w-full object-cover" />
          </div>
        </section>

        {/* Our Modules */}
        <section className="flex min-h-0 flex-1 flex-col px-3 pt-2">
          <div className="mb-1 flex items-end justify-between pl-2 pr-1">
            <h2 className="text-[14px] font-extrabold tracking-tight text-st-green">Our Modules</h2>
            <Link to="/explore" className="text-[11px] font-bold text-st-green">
              See All <span aria-hidden="true">&rsaquo;</span>
            </Link>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-1.5 content-stretch">
            {modules.map((m) => (
              <Link
                key={m.name}
                to={m.to}
                className={`flex min-h-0 items-center gap-2 rounded-2xl ${m.bg} ${m.text} px-3 py-1 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
              >
                <CategoryArt kind={m.kind} className="h-8 w-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[10.5px] font-extrabold leading-tight">{m.name}</h3>
                  <p className="mt-0.5 text-[8px] font-semibold leading-[1.15] opacity-90">
                    {m.line1}<br />{m.line2}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Beauty banner */}
        <section className="mx-3 mb-1 mt-1.5 shrink-0 overflow-hidden rounded-2xl bg-[#FAE7BF] px-3 pb-1 pt-0.5">
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 300 40" className="h-[22px] w-full" aria-hidden="true">
              <circle cx="70" cy="20" r="14" fill="#015327" />
              <path d="M70 8 l2.4 6 6.8 0.7 -5.2 4.3 1.7 6.8 -5.7-3.6 -5.7 3.6 1.7-6.8 -5.2-4.3 6.8-0.7z" fill="#F1AE1E" />
              <path d="M130 34 Q155 8 180 34 Z" fill="#B62B1F" />
              <path d="M165 34 Q190 13 215 34 Z" fill="#0072C6" />
              <circle cx="235" cy="19" r="13" fill="#1EB53A" />
              <path d="M235 11v16M224 19h22" stroke="#FCF5EA" strokeWidth="2.2" />
            </svg>
          </div>
          <p className="text-center text-[9px] font-extrabold leading-none text-st-green">The Beauty of Sierra Leone</p>
        </section>
      </div>
    </div>
  )
}
