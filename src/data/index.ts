import type { Language } from "@/lib/types"
import { chineseWords, chineseSentences } from "./chinese"
import { spanishWords, spanishSentences } from "./spanish"
import { arabicWords, arabicSentences } from "./arabic"
import { swahiliWords, swahiliSentences } from "./swahili"
import { kenyanSwahiliWords, kenyanSwahiliSentences } from "./kenyan-swahili"
import { mendeWords, mendeSentences } from "./mende"
import { krioWords, krioSentences } from "./krio"

export const languages: Language[] = [
  { slug: "chinese", name: "中文", flag: "🇨🇳", words: chineseWords, sentences: chineseSentences },
  { slug: "spanish", name: "Español", flag: "🇪🇸", words: spanishWords, sentences: spanishSentences },
  { slug: "arabic", name: "العربية", flag: "🇸🇦", words: arabicWords, sentences: arabicSentences },
  { slug: "swahili", name: "Kiswahili", flag: "🇹🇿", words: swahiliWords, sentences: swahiliSentences },
  { slug: "kenyan-swahili", name: "Kiswahili cha Kenya", flag: "🇰🇪", words: kenyanSwahiliWords, sentences: kenyanSwahiliSentences },
  { slug: "mende", name: "Mɛnde yia", flag: "🇸🇱", words: mendeWords, sentences: mendeSentences },
  { slug: "krio", name: "Krio", flag: "🇸🇱", words: krioWords, sentences: krioSentences },
]

export function getLanguage(slug: string) {
  return languages.find((l) => l.slug === slug)
}
