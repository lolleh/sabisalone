import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { languages } from "@/data"
import SpeakButton from "@/components/SpeakButton"

type Kind = "word" | "sentence"
type Entry = { lang: string; id: string; kind: Kind; text: string; file: string; mime: string; updatedAt: string }
type Item = { id: string; kind: Kind; source: string; target: string; transliteration?: string; category: string }

function keyOf(lang: string, kind: Kind, id: string) {
  return `${lang}:${kind}:${id}`
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export default function AdminPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState<string | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [lang, setLang] = useState(languages[0]?.slug || "")
  const [kind, setKind] = useState<Kind>("word")
  const [query, setQuery] = useState("")
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const [selected, setSelected] = useState<Item | null>(null)
  const [status, setStatus] = useState<string>("")
  const [recording, setRecording] = useState(false)
  const [draftUrl, setDraftUrl] = useState<string | null>(null)
  const [draftBlob, setDraftBlob] = useState<Blob | null>(null)
  const [draftName, setDraftName] = useState<string>("")
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  const language = useMemo(() => languages.find((l) => l.slug === lang), [lang])

  const items: Item[] = useMemo(() => {
    if (!language) return []
    const src = kind === "word" ? language.words : language.sentences
    return src.map((it: any) => ({
      id: it.id,
      kind,
      source: it.source,
      target: it.target,
      transliteration: it.transliteration,
      category: it.category || "General",
    }))
  }, [language, kind])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((it) =>
      [it.source, it.target, it.transliteration || "", it.category, it.id].some((v) => v.toLowerCase().includes(q))
    )
  }, [items, query])

  async function loadEntries(currentLang = lang) {
    const res = await fetch(`/api/audio-db?lang=${encodeURIComponent(currentLang)}`)
    if (res.status === 401) {
      navigate("/admin/login", { replace: true })
      return
    }
    const data = await res.json()
    const map: Record<string, Entry> = {}
    for (const e of data.entries || []) map[keyOf(e.lang, e.kind, e.id)] = e
    setEntries(map)
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/session")
        const data = await res.json()
        if (!data.authenticated) {
          navigate("/admin/login", { replace: true })
          return
        }
        setAuthUser(data.user || "admin")
      } catch {
        navigate("/admin/login", { replace: true })
        return
      } finally {
        setAuthChecked(true)
      }
    })()
  }, [navigate])

  useEffect(() => {
    if (!authChecked || !authUser) return
    loadEntries(lang).catch(() => setStatus("Failed to load audio database."))
  }, [lang, authChecked, authUser])
  useEffect(() => () => { if (draftUrl) URL.revokeObjectURL(draftUrl); streamRef.current?.getTracks().forEach(t => t.stop()) }, [draftUrl])

  function selectItem(item: Item) {
    setSelected(item)
    setStatus("")
    if (draftUrl) URL.revokeObjectURL(draftUrl)
    setDraftUrl(null)
    setDraftBlob(null)
    setDraftName("")
  }

  async function startRecording() {
    try {
      setStatus("")
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"]
      const mimeType = preferred.find((m) => MediaRecorder.isTypeSupported(m)) || ""
      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" })
        if (draftUrl) URL.revokeObjectURL(draftUrl)
        setDraftBlob(blob)
        setDraftUrl(URL.createObjectURL(blob))
        setDraftName("recording")
        stream.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      mediaRecorderRef.current = mr
      mr.start()
      setRecording(true)
    } catch (err: any) {
      setStatus(`Microphone error: ${err?.message || err}`)
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop()
    setRecording(false)
  }

  function onUploadFile(file: File | null) {
    if (!file) return
    if (draftUrl) URL.revokeObjectURL(draftUrl)
    setDraftBlob(file)
    setDraftUrl(URL.createObjectURL(file))
    setDraftName(file.name)
  }

  async function saveDraft() {
    if (!selected || !draftBlob) return
    setStatus("Saving...")
    const audioBase64 = await blobToBase64(draftBlob)
    const res = await fetch("/api/audio-db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang,
        id: selected.id,
        kind: selected.kind,
        text: selected.target,
        mime: draftBlob.type || "audio/webm",
        audioBase64,
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (!res.ok) {
      setStatus(`Save failed: ${data.error || res.status}`)
      return
    }
    setStatus("Saved. This override will be used for Listen.")
    await loadEntries(lang)
  }

  async function deleteOverride(item: Item) {
    if (!confirm(`Delete custom audio for "${item.target}"?`)) return
    setStatus("Deleting...")
    const res = await fetch(`/api/audio-db?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(item.id)}&kind=${encodeURIComponent(item.kind)}`, { method: "DELETE" })
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (!res.ok) { setStatus("Delete failed."); return }
    if (selected && selected.id === item.id && selected.kind === item.kind) {
      if (draftUrl) URL.revokeObjectURL(draftUrl)
      setDraftUrl(null); setDraftBlob(null); setDraftName("")
    }
    setStatus("Deleted override.")
    await loadEntries(lang)
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {})
    navigate("/admin/login", { replace: true })
  }

  const selectedKey = selected ? keyOf(lang, selected.kind, selected.id) : ""
  const selectedEntry = selectedKey ? entries[selectedKey] : undefined

  if (!authChecked) return <div className="py-10 text-center text-gray-500">Checking admin session...</div>
  if (!authUser) return null

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audio Admin</h1>
          <p className="mt-1 text-gray-600">Record or upload custom pronunciation audio. Saved audio overrides the default TTS for that word/sentence.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-gray-500">Signed in as <span className="font-medium text-gray-800">{authUser}</span></span>
          <button onClick={logout} className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-700 hover:bg-gray-50">Log out</button>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-4">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Language</span>
          <select value={lang} onChange={(e) => { setLang(e.target.value); setSelected(null) }} className="w-full rounded-lg border border-gray-300 px-3 py-2">
            {languages.map((l) => <option key={l.slug} value={l.slug}>{l.flag} {l.name} ({l.slug})</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Type</span>
          <select value={kind} onChange={(e) => { setKind(e.target.value as Kind); setSelected(null) }} className="w-full rounded-lg border border-gray-300 px-3 py-2">
            <option value="word">Words</option>
            <option value="sentence">Sentences</option>
          </select>
        </label>
        <label className="text-sm md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">Search</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search source, target, category, id..." className="w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-200 px-4 py-3 text-sm text-gray-600">
            {filtered.length} {kind}s {query ? `(filtered)` : ""} · {Object.values(entries).filter(e => e.kind === kind).length} custom audio override(s) for this language
          </div>
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-3 py-2">Target</th>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2">Audio</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 400).map((item) => {
                  const has = !!entries[keyOf(lang, item.kind, item.id)]
                  const active = selected?.id === item.id && selected?.kind === item.kind
                  return (
                    <tr key={item.id} className={`border-t border-gray-100 ${active ? "bg-sl-green/5" : ""}`}>
                      <td className="px-3 py-2">
                        <div className="font-medium text-gray-900">{item.target}</div>
                        <div className="text-xs text-gray-400">{item.id} · {item.category}</div>
                      </td>
                      <td className="px-3 py-2 text-gray-700">{item.source}</td>
                      <td className="px-3 py-2">
                        {has ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">custom</span> : <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">default</span>}
                      </td>
                      <td className="px-3 py-2">
                        <button onClick={() => selectItem(item)} className="rounded-md border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">Edit</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {filtered.length > 400 && <div className="px-3 py-2 text-xs text-gray-500">Showing first 400 results. Use search to narrow.</div>}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          {!selected ? (
            <p className="text-gray-500">Select a word/sentence to record or upload audio.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-gray-400">Selected {selected.kind}</div>
                <div className="mt-1 text-2xl font-semibold text-gray-900">{selected.target}</div>
                <div className="text-gray-600">{selected.source}</div>
                {selected.transliteration && <div className="text-sm italic text-gray-400">{selected.transliteration}</div>}
                <div className="mt-2 text-xs text-gray-400">{selected.id} · {selected.category}</div>
              </div>

              <div className="rounded-lg bg-gray-50 p-3">
                <div className="mb-2 text-sm font-medium text-gray-700">Current playback</div>
                <div className="flex items-center gap-3">
                  <SpeakButton text={selected.target} lang={lang} audioId={selected.id} kind={selected.kind} />
                  <span className="text-xs text-gray-500">{selectedEntry ? `Using custom override (${new Date(selectedEntry.updatedAt).toLocaleString()})` : "Using default TTS/fallback"}</span>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-gray-200 p-3">
                <div className="text-sm font-medium text-gray-700">Record</div>
                <div className="flex gap-2">
                  {!recording ? (
                    <button onClick={startRecording} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700">Record</button>
                  ) : (
                    <button onClick={stopRecording} className="rounded-lg bg-gray-800 px-3 py-2 text-sm font-medium text-white hover:bg-black">Stop</button>
                  )}
                  <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    Upload file
                    <input type="file" accept="audio/*" className="hidden" onChange={(e) => onUploadFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
                {draftUrl && (
                  <div className="space-y-2">
                    <div className="text-xs text-gray-500">Draft: {draftName || "audio"} {draftBlob ? `(${Math.round(draftBlob.size / 1024)} KB, ${draftBlob.type || "audio"})` : ""}</div>
                    <audio controls src={draftUrl} className="w-full" />
                    <div className="flex gap-2">
                      <button onClick={saveDraft} disabled={!draftBlob} className="rounded-lg bg-sl-green px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">Save override</button>
                      <button onClick={() => { if (draftUrl) URL.revokeObjectURL(draftUrl); setDraftUrl(null); setDraftBlob(null); setDraftName("") }} className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">Discard draft</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button onClick={() => deleteOverride(selected)} disabled={!selectedEntry} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">Delete override</button>
                {selectedEntry && <span className="text-xs text-gray-500">Current file: {selectedEntry.file}</span>}
              </div>

              {status && <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">{status}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
