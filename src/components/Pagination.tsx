interface Props {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export default function Pagination({ currentPage, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null

  const pages: (number | string)[] = []
  const delta = 1
  const left = Math.max(2, currentPage - delta)
  const right = Math.min(totalPages - 1, currentPage + delta)

  pages.push(1)
  if (left > 2) pages.push("...")
  for (let i = left; i <= right; i++) pages.push(i)
  if (right < totalPages - 1) pages.push("...")
  if (totalPages > 1) pages.push(totalPages)

  return (
    <div className="mt-4 flex items-center justify-center gap-1">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="rounded-lg px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent"
      >
        &larr; Prev
      </button>
      {pages.map((p, i) =>
        typeof p === "string" ? (
          <span key={`ellipsis-${i}`} className="px-1 text-sm text-gray-400">
            ...
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`min-w-[2rem] rounded-lg px-2 py-1.5 text-sm font-medium transition ${
              p === currentPage
                ? "bg-sl-green text-white"
                : "text-gray-600 hover:bg-gray-200"
            }`}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="rounded-lg px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent"
      >
        Next &rarr;
      </button>
    </div>
  )
}
