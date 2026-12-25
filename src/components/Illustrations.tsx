import { useId, type SVGProps } from "react"
import logoWide from "@/assets/sabisalone-logo-wide.png"

type ArtProps = SVGProps<SVGSVGElement>

const ink = "#172820"
const green = "#023E25"
const greenBright = "#1EB53A"
const gold = "#F1AE1E"
const goldBright = "#F6B628"
const blue = "#0072C6"
const sky = "#CFE6F5"
const red = "#B62B1F"
const cream = "#FCF5EA"

export function SabiLogo({ light = false, large = false, className = "", imgClassName = "" }: { light?: boolean; large?: boolean; className?: string; imgClassName?: string }) {
  return (
    <div className={`inline-flex items-center ${className}`}>
      <img
        src={logoWide}
        alt="SabiSalone"
        className={`${imgClassName || (large ? "h-20" : "h-9")} w-auto shrink-0 object-contain`}
      />
    </div>
  )
}

export function StatusBar({ dark = false }: { dark?: boolean }) {
  const color = dark ? "#FCF5EA" : ink
  return (
    <div className="flex h-9 items-center justify-between pl-9 pr-5 pt-7 text-[12px] font-bold select-none" style={{ color }}>
      <span>9:41</span>
      <div className="flex items-center gap-1.5">
        <svg viewBox="0 0 18 12" className="h-3 w-[18px]" fill="currentColor" aria-hidden="true">
          <rect x="0" y="8" width="3" height="4" rx="0.7" />
          <rect x="4.5" y="6" width="3" height="6" rx="0.7" />
          <rect x="9" y="3.5" width="3" height="8.5" rx="0.7" />
          <rect x="13.5" y="1" width="3" height="11" rx="0.7" />
        </svg>
        <svg viewBox="0 0 16 12" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M1.5 4.2a10 10 0 0113 0" />
          <path d="M4 7a6.5 6.5 0 018 0" />
          <circle cx="8" cy="10" r="1" fill="currentColor" stroke="none" />
        </svg>
        <svg viewBox="0 0 26 12" className="h-3 w-[26px]" fill="none" aria-hidden="true">
          <rect x="0.7" y="1" width="21" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.3" />
          <rect x="2.5" y="2.8" width="16" height="6.4" rx="1.2" fill="currentColor" />
          <path d="M23.5 4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}

/** Colorful flat-vector cultural illustration for the Home hero */
export function HomeHeroArt(props: ArtProps) {
  return (
    <svg viewBox="0 0 440 240" className="w-full" role="img" aria-label="Sierra Leone cultural illustration" {...props}>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDEEF8" />
          <stop offset="100%" stopColor="#FCF5EA" />
        </linearGradient>
        <linearGradient id="groundGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#015327" />
          <stop offset="100%" stopColor="#023E25" />
        </linearGradient>
      </defs>
      <rect width="440" height="240" fill="url(#skyGrad)" />
      {/* Sun & rays */}
      <circle cx="330" cy="62" r="34" fill={goldBright} stroke={ink} strokeWidth="2" />
      <g stroke={gold} strokeWidth="3" strokeLinecap="round">
        <path d="M330 12v10M330 102v10M280 62h10M370 62h10M294 26l7 7M359 91l7 7M366 26l-7 7M301 91l-7 7" />
      </g>
      {/* Distant mountains */}
      <path d="M0 160 L70 92 L130 145 L195 80 L275 155 L345 100 L440 165 L440 240 L0 240 Z" fill="#A7D4E8" stroke={ink} strokeWidth="1.6" />
      <path d="M0 180 L60 130 L125 175 L190 118 L260 178 L340 132 L440 185 L440 240 L0 240 Z" fill={greenBright} stroke={ink} strokeWidth="1.8" />
      {/* Rolling hills */}
      <path d="M0 195 Q110 160 220 192 T440 188 L440 240 L0 240 Z" fill="url(#groundGrad)" stroke={ink} strokeWidth="2" />
      {/* Palm tree left */}
      <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M62 198 Q56 155 70 118" fill="none" strokeWidth="6" stroke="#8B5A2B" />
        <path d="M70 118 Q40 98 22 112 Q48 110 70 122" fill={greenBright} />
        <path d="M70 118 Q52 86 38 78 Q58 96 70 122" fill={green} />
        <path d="M70 118 Q92 86 110 88 Q88 102 72 124" fill={greenBright} />
        <path d="M70 118 Q104 108 120 124 Q92 118 72 126" fill={green} />
      </g>
      {/* Sierra Leone flag ribbon */}
      <g transform="translate(135 108)">
        <rect x="0" y="0" width="106" height="58" rx="4" fill="#FFF" stroke={ink} strokeWidth="2" />
        <rect x="0" y="0" width="35" height="58" fill={greenBright} />
        <rect x="35" y="0" width="36" height="58" fill="#FFFFFF" />
        <rect x="71" y="0" width="35" height="58" fill={blue} />
        <rect x="0" y="0" width="106" height="58" rx="4" fill="none" stroke={ink} strokeWidth="2" />
      </g>
      {/* Drum center */}
      <g transform="translate(200 178)">
        <path d="M-26 -22 L-22 24 Q0 34 22 24 L26 -22 Z" fill={red} stroke={ink} strokeWidth="2" />
        <ellipse cx="0" cy="-22" rx="26" ry="9" fill={cream} stroke={ink} strokeWidth="2" />
        <path d="M-23 -8 L-18 20 M-8 -10 L-5 26 M8 -10 L5 26 M23 -8 L18 20" stroke={goldBright} strokeWidth="2" />
        <path d="M-24 -18 L-34 30 M24 -18 L34 30" stroke={gold} strokeWidth="2.5" />
      </g>
      {/* Dancing figure right */}
      <g transform="translate(310 140)" stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <circle cx="0" cy="0" r="11" fill="#7A4A2B" />
        <path d="M-12 -6 Q0 -19 12 -6 Z" fill={goldBright} />
        <path d="M-12 14 Q0 8 12 14 L16 54 L-16 54 Z" fill={gold} />
        <path d="M-12 18 L-32 6 M12 18 L34 4" stroke="#7A4A2B" strokeWidth="5" strokeLinecap="round" />
        <path d="M-8 54 L-14 86 M8 54 L16 86" stroke="#7A4A2B" strokeWidth="5" strokeLinecap="round" />
        <path d="M-19 54 L19 54" stroke={red} strokeWidth="6" />
      </g>
      {/* Decorative diamonds */}
      <g fill={goldBright} stroke={ink} strokeWidth="1.2">
        <path d="M32 42 l7 7 -7 7 -7 -7z" />
        <path d="M402 34 l6 6 -6 6 -6 -6z" />
        <path d="M390 140 l5 5 -5 5 -5 -5z" />
      </g>
      {/* Bottom dark green ribbon */}
      <path d="M0 214 Q110 198 220 212 T440 206 L440 240 L0 240 Z" fill={green} />
      <circle cx="30" cy="225" r="4" fill={goldBright} />
      <circle cx="410" cy="225" r="4" fill={goldBright} />
    </svg>
  )
}

/** Decorative right-hand panel used in the Explore hero */
export function ExploreHeroArt(props: ArtProps) {
  return (
    <svg viewBox="0 0 170 220" className="h-full w-full" role="img" aria-label="Sierra Leone heritage patterns" {...props}>
      <circle cx="118" cy="48" r="46" fill={goldBright} opacity="0.95" />
      <circle cx="118" cy="48" r="30" fill="none" stroke={green} strokeWidth="3" strokeDasharray="5 5" />
      <path d="M118 20 l6 14 15 1 -11 10 3 15 -13 -8 -13 8 3 -15 -11 -10 15 -1z" fill={green} />
      <path d="M0 140 Q45 100 95 135 T170 125 L170 220 L0 220 Z" fill={greenBright} />
      <path d="M0 170 Q60 140 115 175 T170 165 L170 220 L0 220 Z" fill={gold} />
      {/* Drum */}
      <g transform="translate(58 145)">
        <path d="M-24 -26 L-19 28 Q0 38 19 28 L24 -26 Z" fill={red} stroke={ink} strokeWidth="2" />
        <ellipse cx="0" cy="-26" rx="24" ry="9" fill={cream} stroke={ink} strokeWidth="2" />
        <path d="M-20 -10 L-15 24 M-7 -12 L-5 30 M7 -12 L5 30 M20 -10 L15 24" stroke={goldBright} strokeWidth="2" />
      </g>
      {/* Pattern dots */}
      <g fill={cream}>
        <circle cx="20" cy="30" r="4" /><circle cx="40" cy="55" r="3" />
        <circle cx="150" cy="115" r="4" /><circle cx="18" cy="95" r="4" />
      </g>
      <g fill={green} opacity="0.5">
        <path d="M20 195 l8 8 -8 8 -8 -8z" /><path d="M140 195 l8 8 -8 8 -8 -8z" />
      </g>
    </svg>
  )
}

export type CategoryKind = "lang" | "culture" | "history" | "food" | "quiz" | "stories"

/** Small illustrated tile shown on category / module cards */
export function CategoryArt({ kind, className = "h-14 w-14" }: { kind: CategoryKind; className?: string }) {
  const common = { viewBox: "0 0 64 64", className, "aria-hidden": true as const }
  switch (kind) {
    case "lang":
      return (
        <svg {...common}>
          <rect x="4" y="6" width="56" height="44" rx="12" fill="#D9F0DC" stroke={ink} strokeWidth="2" />
          <path d="M18 50 L14 60 L30 50" fill="#D9F0DC" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="22" cy="28" r="4" fill={green} /><circle cx="32" cy="28" r="4" fill={green} /><circle cx="42" cy="28" r="4" fill={green} />
          <path d="M20 38 Q32 44 44 38" fill="none" stroke={red} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    case "culture":
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="26" fill="#FBE1A8" stroke={ink} strokeWidth="2" />
          <path d="M20 26 L22 46 Q32 52 42 46 L44 26 Z" fill={red} stroke={ink} strokeWidth="2" />
          <ellipse cx="32" cy="26" rx="12" ry="5" fill={cream} stroke={ink} strokeWidth="2" />
          <path d="M22 34 L24 46 M32 33 L32 48 M42 34 L40 46" stroke={goldBright} strokeWidth="2" />
          <path d="M16 22 L10 12 M48 22 L54 12" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="9" cy="10" r="3" fill={goldBright} stroke={ink} strokeWidth="1.5" />
          <circle cx="55" cy="10" r="3" fill={goldBright} stroke={ink} strokeWidth="1.5" />
        </svg>
      )
    case "history":
      return (
        <svg {...common}>
          <rect x="12" y="8" width="40" height="48" rx="5" fill="#F7E5CC" stroke={ink} strokeWidth="2" />
          <path d="M18 18h28M18 26h28M18 34h20M18 42h24" stroke={red} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="48" cy="48" r="10" fill={gold} stroke={ink} strokeWidth="2" />
          <path d="M48 42v6l4 3" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      )
    case "food":
      return (
        <svg {...common}>
          <path d="M10 30 Q10 52 32 52 Q54 52 54 30 Z" fill={green} stroke={ink} strokeWidth="2" />
          <ellipse cx="32" cy="30" rx="22" ry="7" fill={goldBright} stroke={ink} strokeWidth="2" />
          <path d="M24 22 Q20 14 26 10 M32 20 Q28 12 34 8 M40 22 Q36 14 42 10" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <path d="M18 40h28" stroke={red} strokeWidth="3" strokeLinecap="round" />
        </svg>
      )
    case "quiz":
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="24" fill={goldBright} stroke={ink} strokeWidth="2" />
          <path d="M25 24a7 7 0 0114 0c0 5-7 5-7 11" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="32" cy="43" r="3" fill={ink} />
        </svg>
      )
    case "stories":
      return (
        <svg {...common}>
          <path d="M8 14 Q20 8 32 14 Q44 8 56 14 L56 48 Q44 42 32 48 Q20 42 8 48 Z" fill="#F6C9BE" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M32 14v34" stroke={ink} strokeWidth="2" />
          <path d="M14 22h12M14 29h10M38 22h12M38 29h10" stroke={red} strokeWidth="2" strokeLinecap="round" />
          <path d="M42 36 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill={goldBright} />
        </svg>
      )
  }
}

export function HighlightArt({ kind, className = "h-16 w-full" }: { kind: "music" | "drumming" | "attire"; className?: string }) {
  const common = { viewBox: "0 0 100 70", className, "aria-hidden": true as const }
  if (kind === "music") {
    return (
      <svg {...common}>
        <rect width="100" height="70" rx="10" fill="#FBE7BE" />
        <circle cx="50" cy="35" r="24" fill={green} />
        <path d="M36 45V24l24-5v21" fill="none" stroke={goldBright} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="46" r="5" fill={red} stroke={ink} strokeWidth="1.5" />
        <circle cx="56" cy="41" r="5" fill={red} stroke={ink} strokeWidth="1.5" />
        <path d="M18 20l5 5M78 18l-5 5M80 50l-6-4" stroke={gold} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    )
  }
  if (kind === "drumming") {
    return (
      <svg {...common}>
        <rect width="100" height="70" rx="10" fill="#E8ECCB" />
        <path d="M30 25 L34 56 Q50 64 66 56 L70 25 Z" fill={red} stroke={ink} strokeWidth="2" />
        <ellipse cx="50" cy="25" rx="20" ry="7" fill={cream} stroke={ink} strokeWidth="2" />
        <path d="M34 34 L37 55 M43 32 L44 58 M57 32 L56 58 M66 34 L63 55" stroke={goldBright} strokeWidth="2" />
        <path d="M31 22 L19 8 M69 22 L81 8" stroke="#8B5A2B" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <rect width="100" height="70" rx="10" fill="#F7DCCB" />
      <path d="M35 18 Q50 8 65 18 L75 62 L25 62 Z" fill={goldBright} stroke={ink} strokeWidth="2" />
      <path d="M35 18 Q50 32 65 18" fill="none" stroke={red} strokeWidth="3" />
      <path d="M32 42h36M30 52h40" stroke={green} strokeWidth="4" />
      <path d="M42 24l8 8 8-8" fill={red} stroke={ink} strokeWidth="1.5" />
    </svg>
  )
}

/** Hero illustration for a tribe detail screen */
export function TribeHeroArt(props: ArtProps) {
  return (
    <svg viewBox="0 0 440 185" className="w-full" role="img" aria-label="Traditional Sierra Leone cultural artwork" {...props}>
      <rect width="440" height="185" fill="#F7E9D2" />
      {/* Pattern band top */}
      <g fill="none" stroke={red} strokeWidth="2" opacity="0.7">
        <path d="M0 14 l14 -14 M28 14 l14 -14 M56 14 l14 -14 M84 14 l14 -14 M112 14 l14 -14 M140 14 l14 -14 M168 14 l14 -14 M196 14 l14 -14 M224 14 l14 -14 M252 14 l14 -14 M280 14 l14 -14 M308 14 l14 -14 M336 14 l14 -14 M364 14 l14 -14 M392 14 l14 -14 M420 14 l14 -14" />
      </g>
      {/* Geometric circles */}
      <circle cx="78" cy="92" r="46" fill={green} stroke={ink} strokeWidth="2" />
      <circle cx="78" cy="92" r="32" fill="none" stroke={goldBright} strokeWidth="3" strokeDasharray="6 5" />
      <circle cx="78" cy="92" r="16" fill={goldBright} />
      <path d="M78 76 l4 10 10 1 -8 7 2 10 -8 -6 -8 6 2 -10 -8 -7 10 -1z" fill={red} />
      {/* Central Mende mask */}
      <g transform="translate(220 95)" stroke={ink} strokeWidth="2">
        <path d="M-32 -52 Q0 -70 32 -52 L36 0 Q32 46 0 58 Q-32 46 -36 0 Z" fill="#8B5A2B" />
        <path d="M-30 -46 Q0 -62 30 -46 L30 -18 Q0 -26 -30 -18 Z" fill={red} />
        <path d="M-24 -10 h16 v8 h-16z M8 -10 h16 v8 h-16z" fill={cream} />
        <circle cx="-16" cy="-6" r="3" fill={ink} /><circle cx="16" cy="-6" r="3" fill={ink} />
        <path d="M0 -8 L0 18 M-14 28 Q0 38 14 28" fill="none" stroke={cream} strokeWidth="3" strokeLinecap="round" />
        <path d="M-32 -52 L-48 -64 M32 -52 L48 -64" stroke={goldBright} strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* Right dancing drummer */}
      <g transform="translate(352 86)" stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <circle cx="0" cy="-32" r="13" fill="#7A4A2B" />
        <path d="M-15 -40 Q0 -56 15 -40 Z" fill={goldBright} />
        <path d="M-16 -14 Q0 -20 16 -14 L22 42 L-22 42 Z" fill={blue} />
        <path d="M-16 -8 L-38 8 M16 -8 L38 4" stroke="#7A4A2B" strokeWidth="6" strokeLinecap="round" />
        <path d="M-10 42 L-18 82 M10 42 L18 82" stroke="#7A4A2B" strokeWidth="6" strokeLinecap="round" />
        <path d="M-26 42 Q0 56 26 42" fill="none" stroke={goldBright} strokeWidth="5" />
      </g>
      {/* Bottom pattern strip */}
      <path d="M0 160 H440 V185 H0 Z" fill={green} />
      <g fill={goldBright}>
        <path d="M25 172 l5 5 -5 5 -5 -5z" /><path d="M85 172 l5 5 -5 5 -5 -5z" />
        <path d="M145 172 l5 5 -5 5 -5 -5z" /><path d="M205 172 l5 5 -5 5 -5 -5z" />
        <path d="M265 172 l5 5 -5 5 -5 -5z" /><path d="M325 172 l5 5 -5 5 -5 -5z" />
        <path d="M385 172 l5 5 -5 5 -5 -5z" />
      </g>
    </svg>
  )
}

/** Sabi AI emblem: a voice microphone with sound waves inside a conversation bubble. */
export function SabiAiLogo({ className = "st-nav-icon", ...props }: ArtProps) {
  const uid = useId().replace(/:/g, "")
  const bgId = `sabiAiBg-${uid}`
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Sabi AI voice assistant" {...props}>
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0A6B3B" />
          <stop offset="100%" stopColor="#023E25" />
        </linearGradient>
      </defs>
      <path
        d="M15 7h34a9 9 0 0 1 9 9v22a9 9 0 0 1-9 9H29l-11 9 2.5-9H15a9 9 0 0 1-9-9V16a9 9 0 0 1 9-9Z"
        fill={`url(#${bgId})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round"
      />
      <path
        d="M16 11h32a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H27l-6.5 5 1.5-5h-6a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5Z"
        fill="none" stroke={goldBright} strokeWidth="1" opacity="0.5" strokeLinejoin="round"
      />
      <g fill="none" stroke="#F9D268" strokeLinecap="round">
        <path d="M20 20Q15 26.5 20 33" strokeWidth="2.4" />
        <path d="M15 17Q8 26.5 15 36" strokeWidth="2" opacity="0.85" />
        <path d="M44 20Q49 26.5 44 33" strokeWidth="2.4" />
        <path d="M49 17Q56 26.5 49 36" strokeWidth="2" opacity="0.85" />
      </g>
      <rect x="26.5" y="14" width="11" height="19" rx="5.5" fill={cream} stroke={ink} strokeWidth="2" />
      <path d="M29.5 20h5M29.5 24h5" stroke={green} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M22 27Q22 37 32 37T42 27" fill="none" stroke={goldBright} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M32 37v5M26 42h12" fill="none" stroke={goldBright} strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="m51 8 1.1 2.9L55 12l-2.9 1.1L51 16l-1.1-2.9L47 12l2.9-1.1Z"
        fill={red} stroke={ink} strokeWidth="1" strokeLinejoin="round"
      />
    </svg>
  )
}

export type NavKey = "home" | "explore" | "quizzes" | "saved" | "profile" | "ai"

export function NavIcon({ name, active }: { name: NavKey; active: boolean }) {
  const common = {
    className: "st-nav-icon",
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  }
  const outline = active ? ink : "#8B978F"
  const svgProps = { ...common, stroke: outline, opacity: active ? 1 : 0.62 }
  switch (name) {
    case "home":
      return (
        <svg {...svgProps}>
          <path d="M4 14.5 16 5l12 9.5Z" fill={greenBright} strokeWidth="1.9" />
          <path d="M6.5 13.5V25a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2V13.5" fill="#FBE1A8" strokeWidth="1.9" />
          <path d="M13 27v-6.8a3 3 0 0 1 6 0V27" fill={green} strokeWidth="1.8" />
          <circle cx="22" cy="18.5" r="1.7" fill={red} strokeWidth="1.1" />
        </svg>
      )
    case "explore":
      return (
        <svg {...svgProps}>
          <circle cx="16" cy="16" r="11.5" fill={sky} strokeWidth="1.9" />
          <path d="M16 4.5v1.6M16 25.9v1.6M4.5 16h1.6M25.9 16h1.6" strokeWidth="1.6" />
          <path d="m21.6 10.4-3.1 8.1-8.1 3.1 3.1-8.1z" fill={gold} strokeWidth="1.5" />
          <path d="m21.6 10.4-3.1 8.1-3.2-3.2z" fill={red} stroke="none" />
          <circle cx="16" cy="16" r="1.2" fill={green} stroke="none" />
        </svg>
      )
    case "quizzes":
      return (
        <svg {...svgProps}>
          <rect x="5" y="5.5" width="19" height="21" rx="4.5" fill={goldBright} strokeWidth="1.9" />
          <path d="M12.5 12.6a3.2 3.2 0 1 1 4.5 3c-1.2.5-2 .9-2 2.2" stroke={green} strokeWidth="2.2" />
          <circle cx="15" cy="21.2" r="1.3" fill={green} stroke="none" />
          <path d="m25.3 4.8 1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill={red} strokeWidth="1.1" />
        </svg>
      )
    case "saved":
      return (
        <svg {...svgProps}>
          <path d="M8 5.5h16a1.5 1.5 0 0 1 1.5 1.5v19.5L16 21.2 6.5 26.5V7A1.5 1.5 0 0 1 8 5.5Z" fill={red} strokeWidth="1.9" />
          <path d="M16 17.4c-2.6-1.7-3.5-3.3-2.7-4.7.7-1.3 2.3-1.4 2.7-.3.4-1.1 2-1 2.7.3.8 1.4-.1 3-2.7 4.7Z" fill={goldBright} strokeWidth="1" />
        </svg>
      )
    case "profile":
      return (
        <svg {...svgProps}>
          <circle cx="16" cy="12" r="5" fill={gold} strokeWidth="1.9" />
          <path d="M6.5 27a9.5 9.5 0 0 1 19 0" fill={greenBright} strokeWidth="1.9" />
        </svg>
      )
    case "ai":
      return <SabiAiLogo className="st-nav-icon" />
  }
}
