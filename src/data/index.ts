import type { Language } from "@/lib/types"
import { chineseWords, chineseSentences } from "./chinese"
import { spanishWords, spanishSentences } from "./spanish"
import { arabicWords, arabicSentences } from "./arabic"
import { swahiliWords, swahiliSentences } from "./swahili"

export const languages: Language[] = [
  { slug: "chinese", name: "中文", flag: "🇨🇳", words: chineseWords, sentences: chineseSentences },
  { slug: "spanish", name: "Español", flag: "🇪🇸", words: spanishWords, sentences: spanishSentences },
  { slug: "arabic", name: "العربية", flag: "🇸🇦", words: arabicWords, sentences: arabicSentences },
  { slug: "swahili", name: "Kiswahili", flag: "🇹🇿", words: swahiliWords, sentences: swahiliSentences },
]

export function getLanguage(slug: string) {
  return languages.find((l) => l.slug === slug)
}
