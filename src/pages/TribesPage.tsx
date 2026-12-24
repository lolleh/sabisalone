import { Link } from "react-router-dom"
import { languages } from "@/data"
import { SabiLogo } from "@/components/Illustrations"

export default function TribesPage() {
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

        <div className="mt-5 grid grid-cols-2 gap-3">
          {languages.map((lang) => (
            <Link
              key={lang.slug}
              to={`/language/${lang.slug}`}
              className="flex flex-col rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="text-2xl">{lang.flag}</span>
              <h2 className="mt-2 text-[13px] font-extrabold leading-tight text-st-green">{lang.name}</h2>
              <span className="mt-2 text-[10px] font-bold text-st-gold">Explore &rarr;</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
