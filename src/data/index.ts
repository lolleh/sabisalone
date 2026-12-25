import type { Language } from "../lib/types"
import { mendeWords, mendeSentences } from "./mende"
import { krioWords, krioSentences } from "./krio"
import { temneWords, temneSentences } from "./temne"
import { fullahWords, fullahSentences } from "./fullah"
import { limbaWords, limbaSentences } from "./limba"
import { konoWords, konoSentences } from "./kono"
import { kissiWords, kissiSentences } from "./kissi"
import { kurankoWords, kurankoSentences } from "./kuranko"
import { mandingoWords, mandingoSentences } from "./mandingo"

export const languages: Language[] = [
  { slug: "mende", name: "Mɛnde yia", flag: "🇸🇱", words: mendeWords, sentences: mendeSentences },
  { slug: "temne", name: "KʌThemnɛ", flag: "🇸🇱", words: temneWords, sentences: temneSentences },
  { slug: "krio", name: "Krio", flag: "🇸🇱", words: krioWords, sentences: krioSentences },
  { slug: "fullah", name: "Fullah (Pular)", flag: "🇸🇱", words: fullahWords, sentences: fullahSentences },
  { slug: "limba", name: "Limba", flag: "🇸🇱", words: limbaWords, sentences: limbaSentences },
  { slug: "kono", name: "Kono", flag: "🇸🇱", words: konoWords, sentences: konoSentences },
  { slug: "kissi", name: "Kissi", flag: "🇸🇱", words: kissiWords, sentences: kissiSentences },
  { slug: "kuranko", name: "Kuranko", flag: "🇸🇱", words: kurankoWords, sentences: kurankoSentences },
  { slug: "mandingo", name: "Mandingo", flag: "🇸🇱", words: mandingoWords, sentences: mandingoSentences },
]

export function getLanguage(slug: string) {
  return languages.find((l) => l.slug === slug)
}
