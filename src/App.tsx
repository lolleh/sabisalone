import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom"
import Home from "@/pages/Home"
import ExplorePage from "@/pages/ExplorePage"
import TribesPage from "@/pages/TribesPage"
import LanguagePage from "@/pages/LanguagePage"
import LearnPage from "@/pages/LearnPage"
import QuizPage from "@/pages/QuizPage"
import ProgressPage from "@/pages/ProgressPage"
import AdminPage from "@/pages/AdminPage"
import AdminLoginPage from "@/pages/AdminLoginPage"
import AiChatPage from "@/pages/AiChatPage"
import { SabiAiLogo, SabiLogo } from "@/components/Illustrations"
import { BottomNav } from "@/components/BottomNav"

function WebLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const isAdminPage = pathname.startsWith("/admin")
  return (
    <div className="min-h-screen bg-st-cream-bg text-st-ink">
      <header className="sticky top-0 z-40 border-b border-st-green/10 bg-[#FFFDF8]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/web" className="flex items-center"><SabiLogo large={isAdminPage} /></Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-st-ink/65 md:flex">
            <Link to="/web" className="hover:text-st-green">Home</Link>
            <Link to="/explore" className="hover:text-st-green">Explore</Link>
            <Link to="/languages" className="hover:text-st-green">Languages</Link>
            <Link to="/ai" className="inline-flex items-center gap-1.5 hover:text-st-green"><SabiAiLogo className="h-5 w-5" />Sabi AI</Link>
            <Link to="/progress" className="hover:text-st-green">Progress</Link>
            <Link to="/admin" className="hover:text-st-green">Admin</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/" className="hidden rounded-full border border-st-green/15 px-4 py-2 text-[11px] font-semibold text-st-green hover:bg-st-sand sm:inline-flex">Mobile app</Link>
            <Link to="/languages" className="rounded-full bg-st-green px-4 py-2 text-[11px] font-semibold text-st-cream hover:bg-st-green-2">Start learning</Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-st-green/10 bg-white py-5 text-center text-xs text-st-muted">
        Developed by <a href="https://github.com/lolleh" className="font-semibold text-st-green hover:underline">Vamba Lolleh</a>
      </footer>
    </div>
  )
}

function AdminWebPage() {
  return (
    <WebLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <AdminPage />
      </div>
    </WebLayout>
  )
}

function AdminLoginWebPage() {
  return (
    <WebLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <AdminLoginPage />
      </div>
    </WebLayout>
  )
}

function WebOnlyNotice() {
  return (
    <div className="flex min-h-full flex-col bg-st-cream">
      <div className="screen-header">
        <div className="header-inner">
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/" className="icon-btn -ml-1.5" aria-label="Go back">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 19l-7-7 7-7" /></svg>
            </Link>
            <h1 className="header-title truncate">Admin</h1>
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-st-gold">Web Only</p>
        <h2 className="mt-3 text-2xl font-extrabold text-st-green">Admin is available on web</h2>
        <p className="mt-3 max-w-[260px] text-sm leading-relaxed text-st-muted">For security and workspace, the admin dashboard is only accessible from the web view.</p>
        <a href="/web" className="mt-8 inline-flex rounded-full bg-st-green px-6 py-3 text-sm font-bold text-st-cream">Open Web View</a>
      </div>
    </div>
  )
}

function WebPage() {
  return (
    <WebLayout>
        <section className="bg-gradient-to-br from-[#023E25] via-[#015327] to-[#0a5a32] text-st-cream">
          <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-st-gold">SabiSalone web experience</p>
            <h1 className="mt-4 max-w-3xl text-[clamp(2rem,6vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight">
              Know Your Roots.
              <br />Speak Your Culture.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-st-cream/80">
              Discover Sierra Leone&rsquo;s tribes, languages, traditions, food, and stories — on mobile and on the web.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/languages" className="inline-flex items-center rounded-full bg-st-gold px-6 py-3 text-sm font-bold text-st-green hover:bg-st-gold-2">Start learning</Link>
              <Link to="/" className="inline-flex items-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">Open mobile app</Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["9", "Tribes & languages"], ["6", "Culture modules"], ["1", "Nation, many voices"], ["Free", "To explore"]].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-extrabold text-st-green">{v}</p>
                <p className="mt-1 text-[11px] font-semibold text-st-muted">{l}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-st-green">Explore SabiSalone</h2>
          <p className="mt-2 text-sm text-st-muted">Choose a module to begin your cultural journey.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["SabiLang", "Learn local languages with flashcards and quizzes.", "/languages"],
              ["SabiCulture", "Explore traditions, clothing, music, and customs.", "/culture"],
              ["SabiHistory", "Discover the origins and stories of our people.", "/history"],
              ["SabiFood", "Traditional dishes and food culture.", "/food"],
              ["SabiQuiz", "Test your knowledge of languages and culture.", "/quiz"],
              ["SabiStories", "Folktales and stories from Sierra Leone's tribes.", "/stories"],
            ].map(([title, desc, to]) => (
              <Link key={title} to={to} className="group rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                <h3 className="text-base font-extrabold text-st-green">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-st-muted">{desc}</p>
                <span className="mt-4 inline-flex text-xs font-bold text-st-green">Open &rarr;</span>
              </Link>
            ))}
          </div>
        </section>
    </WebLayout>
  )
}

function AppShell() {
  return (
    <div className="stage">
      <div className="phone-shell">
        <div className="statusbar-light">
          <div className="flex h-9 items-center justify-between px-6 pt-2 text-[12px] font-bold text-st-ink">
            <span className="flex items-center gap-1.5">
              <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor" aria-hidden="true">
                <rect x="0" y="7" width="3" height="4" rx="0.8" />
                <rect x="4.5" y="5" width="3" height="6" rx="0.8" />
                <rect x="9" y="2.5" width="3" height="8.5" rx="0.8" />
                <rect x="13.5" y="0" width="3" height="11" rx="0.8" />
              </svg>
              <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor" aria-hidden="true">
                <path d="M8 10.2 5.4 7.6a3.7 3.7 0 0 1 5.2 0L8 10.2Zm0-4.9a6.7 6.7 0 0 0-4.7 1.9L1.5 5.4a9.2 9.2 0 0 1 13 0l-1.8 1.8A6.7 6.7 0 0 0 8 5.3Zm0-4.7a11.5 11.5 0 0 0-8.1 3.3L-1.9 2.1a13.9 13.9 0 0 1 19.8 0l-1.8 1.8A11.5 11.5 0 0 0 8 0.6Z" />
              </svg>
              <svg width="25" height="12" viewBox="0 0 25 12" aria-hidden="true">
                <rect x="0.5" y="0.5" width="21" height="11" rx="3" stroke="currentColor" fill="none" opacity="0.5" />
                <rect x="2.5" y="2.5" width="15" height="7" rx="1.5" fill="currentColor" />
                <path d="M23 4v4a2.2 2.2 0 0 0 0-4Z" fill="currentColor" opacity="0.6" />
              </svg>
            </span>
          </div>
        </div>

        <main className="app-scroll">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/ai" element={<AiChatPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/languages" element={<TribesPage />} />
            <Route path="/culture" element={<ComingSoon title="SabiCulture" desc="Explore traditions, clothing, music, and customs from Sierra Leone's tribes." />} />
            <Route path="/history" element={<ComingSoon title="SabiHistory" desc="Discover the origins and stories of Sierra Leone's people." />} />
            <Route path="/food" element={<ComingSoon title="SabiFood" desc="Traditional dishes and food culture from across Sierra Leone." />} />
            <Route path="/quiz" element={<ComingSoon title="Quizzes" desc="Test your knowledge of Sierra Leone languages and culture." />} />
            <Route path="/stories" element={<ComingSoon title="SabiStories" desc="Folktales and stories from Sierra Leone's tribes." />} />
            <Route path="/saved" element={<ComingSoon title="Saved" desc="Your saved words, phrases, and stories will appear here." />} />
            <Route path="/language/:slug" element={<LanguagePage />} />
            <Route path="/language/:slug/learn" element={<LearnPage />} />
            <Route path="/language/:slug/quiz" element={<QuizPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/admin/login" element={<WebOnlyNotice />} />
            <Route path="/admin" element={<WebOnlyNotice />} />
          </Routes>
        </main>

        <BottomNav />
      </div>
    </div>
  )
}

function Shell() {
  return (
    <Routes>
      <Route path="/web" element={<WebPage />} />
      <Route path="/admin" element={<AdminWebPage />} />
      <Route path="/admin/login" element={<AdminLoginWebPage />} />
      <Route path="/*" element={<AppShell />} />
    </Routes>
  )
}

function ComingSoon({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex min-h-full flex-col bg-st-cream">
      <div className="screen-header">
        <div className="header-inner">
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/" className="icon-btn -ml-1.5" aria-label="Go back">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 19l-7-7 7-7" /></svg>
            </Link>
            <h1 className="header-title truncate">{title}</h1>
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-st-gold">Coming Soon</p>
        <h1 className="mt-3 text-3xl font-extrabold text-st-green">{title}</h1>
        <p className="mt-3 max-w-[260px] text-sm leading-relaxed text-st-muted">{desc}</p>
        <Link to="/" className="mt-8 inline-flex rounded-full bg-st-green px-6 py-3 text-sm font-bold text-st-cream">Back to Home</Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}
