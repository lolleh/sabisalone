import { useNavigate } from "react-router-dom"
import type { ReactNode } from "react"

export function ScreenHeader({
  title,
  backHref,
  right,
  subtitle,
}: {
  title: string
  backHref?: string
  right?: ReactNode
  subtitle?: string
}) {
  const navigate = useNavigate()
  return (
    <header className="screen-header">
      <div className="header-inner">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            className="icon-btn -ml-1.5"
            aria-label="Go back"
            onClick={() => {
              if (backHref) navigate(backHref)
              else navigate(-1)
            }}
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="min-w-0">
            <h1 className="header-title truncate">{title}</h1>
            {subtitle && <p className="mt-0.5 truncate text-[10px] text-white/65">{subtitle}</p>}
          </div>
        </div>
        {right ? <div className="flex shrink-0 items-center gap-1">{right}</div> : <span className="w-8" />}
      </div>
    </header>
  )
}
