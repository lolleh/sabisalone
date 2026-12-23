import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { getLanguage } from "@/data"
import { getLanguageStats } from "@/lib/storage"
import ProgressCard from "@/components/ProgressCard"
import SpeakButton from "@/components/SpeakButton"
import Pagination from "@/components/Pagination"

const ITEMS_PER_PAGE = 20

function CategoryFilter({
  categories,
  selected,
  onSelect,
}: {
  categories: string[]
  selected: string
  onSelect: (cat: string) => void
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <button
        onClick={() => onSelect("All")}
        className={`rounded-full px-3 py-1 text-sm font-medium transition ${
          selected === "All"
            ? "bg-sl-green text-white"
            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
        }`}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => onSelect(cat)}
          className={`rounded-full px-3 py-1 text-sm font-medium transition ${
            selected === cat
              ? "bg-sl-green text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  )
}

function ItemCard({
  source,
  target,
  transliteration,
  lang,
  audioId,
  kind,
}: {
  source: string
  target: string
  transliteration?: string
  lang: string
  audioId: string
  kind: "word" | "sentence"
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3">
      <div>
        <p className="font-medium text-gray-800">{source}</p>
        <p className="text-lg text-sl-green-dark">{target}</p>
        {transliteration && (
          <p className="text-sm italic text-gray-400">{transliteration}</p>
        )}
      </div>
      <SpeakButton text={target} lang={lang} audioId={audioId} kind={kind} />
    </div>
  )
}

export default function LanguagePage() {
  const { slug } = useParams<{ slug: string }>()
  const lang = slug ? getLanguage(slug) : undefined
  const [stats, setStats] = useState<ReturnType<typeof getLanguageStats> | null>(null)

  const [wordCategory, setWordCategory] = useState("All")
  const [sentenceCategory, setSentenceCategory] = useState("All")
  const [wordPage, setWordPage] = useState(1)
  const [sentencePage, setSentencePage] = useState(1)

  useEffect(() => {
    if (slug) setStats(getLanguageStats(slug))
  }, [slug])

  if (!lang || !slug) return <p className="text-center text-gray-500">Language not found</p>

  const wordCategories = [...new Set(lang.words.map((w) => w.category))].sort()
  const sentenceCategories = [
    ...new Set(lang.sentences.map((s) => s.category || "General")),
  ].sort()

  const filteredWords = useMemo(() => {
    const items = wordCategory === "All"
      ? lang.words
      : lang.words.filter((w) => w.category === wordCategory)
    return items
  }, [lang.words, wordCategory])

  const filteredSentences = useMemo(() => {
    const items = sentenceCategory === "All"
      ? lang.sentences
      : lang.sentences.filter((s) => (s.category || "General") === sentenceCategory)
    return items
  }, [lang.sentences, sentenceCategory])

  const wordTotalPages = Math.max(1, Math.ceil(filteredWords.length / ITEMS_PER_PAGE))
  const sentenceTotalPages = Math.max(1, Math.ceil(filteredSentences.length / ITEMS_PER_PAGE))

  const pagedWords = useMemo(
    () => filteredWords.slice((wordPage - 1) * ITEMS_PER_PAGE, wordPage * ITEMS_PER_PAGE),
    [filteredWords, wordPage]
  )

  const pagedSentences = useMemo(
    () => filteredSentences.slice((sentencePage - 1) * ITEMS_PER_PAGE, sentencePage * ITEMS_PER_PAGE),
    [filteredSentences, sentencePage]
  )

  function handleWordCategory(cat: string) {
    setWordCategory(cat)
    setWordPage(1)
  }

  function handleSentenceCategory(cat: string) {
    setSentenceCategory(cat)
    setSentencePage(1)
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link to="/" className="text-sm text-sl-blue hover:underline">&larr; Back</Link>
        <h1 className="mt-2 text-3xl font-bold">
          {lang.flag} {lang.name}
        </h1>
        <p className="text-gray-500 capitalize">{slug}</p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <ProgressCard title="Words Seen" value={stats.wordsLearned} />
          <ProgressCard title="Accuracy" value={`${stats.accuracy}%`} />
          <ProgressCard title="Sessions" value={stats.sessions} />
          <ProgressCard title="Total Reviews" value={stats.totalReviewed} />
        </div>
      )}

      <div className="flex gap-4">
        <Link
          to={`/language/${slug}/learn`}
          className="flex-1 rounded-xl bg-sl-green py-3 text-center text-white transition hover:bg-sl-green-dark"
        >
          Flashcards
        </Link>
        <Link
          to={`/language/${slug}/quiz`}
          className="flex-1 rounded-xl bg-green-600 py-3 text-center text-white transition hover:bg-green-700"
        >
          Quiz
        </Link>
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold text-gray-800">
          Vocabulary
          {wordCategory !== "All" && (
            <span className="ml-2 text-sm font-normal text-gray-400">
              ({filteredWords.length} words)
            </span>
          )}
        </h2>
        <CategoryFilter
          categories={wordCategories}
          selected={wordCategory}
          onSelect={handleWordCategory}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {pagedWords.map((w) => (
            <ItemCard
              key={w.id}
              audioId={w.id}
              kind="word"
              source={w.source}
              target={w.target}
              transliteration={w.transliteration}
              lang={slug}
            />
          ))}
        </div>
        {pagedWords.length === 0 && (
          <p className="py-8 text-center text-gray-400">No words in this category.</p>
        )}
        <Pagination
          currentPage={wordPage}
          totalPages={wordTotalPages}
          onPageChange={setWordPage}
        />
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold text-gray-800">
          Example Sentences
          {sentenceCategory !== "All" && (
            <span className="ml-2 text-sm font-normal text-gray-400">
              ({filteredSentences.length} sentences)
            </span>
          )}
        </h2>
        <CategoryFilter
          categories={sentenceCategories}
          selected={sentenceCategory}
          onSelect={handleSentenceCategory}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {pagedSentences.map((s) => (
            <ItemCard
              key={s.id}
              audioId={s.id}
              kind="sentence"
              source={s.source}
              target={s.target}
              transliteration={s.transliteration}
              lang={slug}
            />
          ))}
        </div>
        {pagedSentences.length === 0 && (
          <p className="py-8 text-center text-gray-400">No sentences in this category.</p>
        )}
        <Pagination
          currentPage={sentencePage}
          totalPages={sentenceTotalPages}
          onPageChange={setSentencePage}
        />
      </div>
    </div>
  )
}
