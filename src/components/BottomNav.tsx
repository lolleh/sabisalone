import { Link, useLocation } from "react-router-dom"
import { NavIcon, type NavKey } from "@/components/Illustrations"

type NavItem = {
  href: string
  label: string
  key: NavKey
  match: (pathname: string) => boolean
}

const isPath = (pathname: string, prefixes: string[]) =>
  prefixes.some((m) => pathname === m || pathname.startsWith(`${m}/`))

const ITEMS: NavItem[] = [
  { href: "/", label: "Home", key: "home", match: (p) => p === "/" },
  {
    href: "/explore",
    label: "Explore",
    key: "explore",
    match: (p) => isPath(p, ["/explore", "/languages", "/culture", "/history", "/food", "/stories", "/language"]),
  },
  {
    href: "/quiz",
    label: "Quizzes",
    key: "quizzes",
    match: (p) => isPath(p, ["/quiz"]) || (p.startsWith("/language/") && p.endsWith("/quiz")),
  },
  { href: "/saved", label: "Saved", key: "saved", match: (p) => isPath(p, ["/saved"]) },
  { href: "/ai", label: "SabiAI", key: "ai", match: (p) => isPath(p, ["/ai"]) },
]

export function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {ITEMS.map((item) => {
        const active = item.match(pathname)
        return (
          <Link
            key={item.href}
            to={item.href}
            className="bottom-nav-item"
            data-active={active}
            aria-current={active ? "page" : undefined}
          >
            <span className="nav-icon-wrap"><NavIcon name={item.key} active={active} /></span>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
