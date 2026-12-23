import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { languages } from "@/data"
import SpeakButton from "@/components/SpeakButton"

type Kind = "word" | "sentence"
type Role = "system_admin" | "audio_trainer"
type User = { id: string; username: string; role: Role; active: boolean; createdAt: string; updatedAt: string }
type Entry = { lang: string; id: string; kind: Kind; text: string; file: string; mime: string; updatedAt: string; selectedSubmissionId?: string }
type Submission = { sid: string; lang: string; id: string; kind: Kind; text: string; file: string; mime: string; uploadedBy: string; uploadedByName: string; createdAt: string }
type Item = { id: string; kind: Kind; source: string; target: string; transliteration?: string; category: string }

function keyOf(lang: string, kind: Kind, id: string) { return `${lang}:${kind}:${id}` }

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary)
}

export default function AdminPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [tab, setTab] = useState<"audio" | "users">("audio")

  // audio state
  const [lang, setLang] = useState(languages[0]?.slug || "")
  const [kind, setKind] = useState<Kind>("word")
  const [query, setQuery] = useState("")
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const [submissions, setSubmissions] = useState<Record<string, Submission[]>>({})
  const [selected, setSelected] = useState<Item | null>(null)
  const [status, setStatus] = useState("")
  const [recording, setRecording] = useState(false)
  const [draftUrl, setDraftUrl] = useState<string | null>(null)
  const [draftBlob, setDraftBlob] = useState<Blob | null>(null)
  const [draftName, setDraftName] = useState("")
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  // user management state
  const [users, setUsers] = useState<User[]>([])
  const [userMsg, setUserMsg] = useState("")
  const [newUsername, setNewUsername] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newRole, setNewRole] = useState<Role>("audio_trainer")
  const [editUser, setEditUser] = useState<User | null>(null)
  const [editPassword, setEditPassword] = useState("")

  const language = useMemo(() => languages.find((l) => l.slug === lang), [lang])
  const isAdmin = authUser?.role === "system_admin"
  const isTrainer = authUser?.role === "audio_trainer"

  const items: Item[] = useMemo(() => {
    if (!language) return []
    const src = kind === "word" ? language.words : language.sentences
    return src.map((it: any) => ({ id: it.id, kind, source: it.source, target: it.target, transliteration: it.transliteration, category: it.category || "General" }))
  }, [language, kind])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((it) => [it.source, it.target, it.transliteration || "", it.category, it.id].some((v) => v.toLowerCase().includes(q)))
  }, [items, query])

  async function loadEntries(currentLang = lang) {
    const res = await fetch(`/api/audio-db?lang=${encodeURIComponent(currentLang)}`)
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    const data = await res.json()
    const map: Record<string, Entry> = {}
    for (const e of data.entries || []) map[keyOf(e.lang, e.kind, e.id)] = e
    const smap: Record<string, Submission[]> = {}
    for (const s of data.submissions || []) {
      const k = keyOf(s.lang, s.kind, s.id)
      smap[k] = [...(smap[k] || []), s]
    }
    setEntries(map)
    setSubmissions(smap)
  }

  async function loadUsers() {
    const res = await fetch("/api/admin/users")
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (res.status === 403) return
    const data = await res.json()
    setUsers(data.users || [])
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/session")
        const data = await res.json()
        if (!data.authenticated) { navigate("/admin/login", { replace: true }); return }
        setAuthUser(data.user || null)
      } catch {
        navigate("/admin/login", { replace: true }); return
      } finally {
        setAuthChecked(true)
      }
    })()
  }, [navigate])

  useEffect(() => { if (authChecked && authUser) loadEntries(lang).catch(() => setStatus("Failed to load audio database.")) }, [lang, authChecked, authUser])
  useEffect(() => { if (authChecked && isAdmin && tab === "users") loadUsers().catch(() => setUserMsg("Failed to load users.")) }, [authChecked, isAdmin, tab])
  useEffect(() => () => { if (draftUrl) URL.revokeObjectURL(draftUrl); streamRef.current?.getTracks().forEach(t => t.stop()) }, [draftUrl])

  function selectItem(item: Item) {
    setSelected(item); setStatus("")
    if (draftUrl) URL.revokeObjectURL(draftUrl)
    setDraftUrl(null); setDraftBlob(null); setDraftName("")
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
        setDraftBlob(blob); setDraftUrl(URL.createObjectURL(blob)); setDraftName("recording")
        stream.getTracks().forEach((t) => t.stop()); streamRef.current = null
      }
      mediaRecorderRef.current = mr
      mr.start(); setRecording(true)
    } catch (err: any) { setStatus(`Microphone error: ${err?.message || err}`) }
  }
  function stopRecording() { mediaRecorderRef.current?.stop(); setRecording(false) }
  function onUploadFile(file: File | null) {
    if (!file) return
    if (draftUrl) URL.revokeObjectURL(draftUrl)
    setDraftBlob(file); setDraftUrl(URL.createObjectURL(file)); setDraftName(file.name)
  }

  async function submitDraft() {
    if (!selected || !draftBlob) return
    setStatus("Uploading submission...")
    const audioBase64 = await blobToBase64(draftBlob)
    const res = await fetch("/api/audio-db/submission", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, id: selected.id, kind: selected.kind, text: selected.target, mime: draftBlob.type || "audio/webm", audioBase64 }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (!res.ok) { setStatus(`Upload failed: ${data.error || res.status}`); return }
    setStatus("Submission saved (pending review).")
    if (draftUrl) URL.revokeObjectURL(draftUrl)
    setDraftUrl(null); setDraftBlob(null); setDraftName("")
    await loadEntries(lang)
  }

  async function selectAsActive(sub: Submission) {
    if (!selected) return
    setStatus("Setting active voice...")
    const res = await fetch("/api/audio-db/select", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, id: selected.id, kind: selected.kind, sid: sub.sid }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (!res.ok) { setStatus(`Failed to set active voice: ${data.error || res.status}`); return }
    setStatus("Active voice updated.")
    await loadEntries(lang)
  }

  async function deleteSubmission(sub: Submission) {
    if (!selected) return
    if (!confirm("Delete this submitted voice sample?")) return
    setStatus("Deleting submission...")
    const res = await fetch(`/api/audio-db/submission?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(selected.id)}&kind=${encodeURIComponent(selected.kind)}&sid=${encodeURIComponent(sub.sid)}`, { method: "DELETE" })
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (!res.ok) { setStatus("Delete failed."); return }
    setStatus("Submission deleted.")
    await loadEntries(lang)
  }

  async function deleteOverride(item: Item) {
    if (!confirm(`Delete active override for "${item.target}"?`)) return
    setStatus("Deleting override...")
    const res = await fetch(`/api/audio-db?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(item.id)}&kind=${encodeURIComponent(item.kind)}`, { method: "DELETE" })
    if (res.status === 401) { navigate("/admin/login", { replace: true }); return }
    if (!res.ok) { setStatus("Delete failed."); return }
    setStatus("Active override deleted.")
    await loadEntries(lang)
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {})
    navigate("/admin/login", { replace: true })
  }

  // user management actions
  async function createUser(e: React.FormEvent) {
    e.preventDefault(); setUserMsg("")
    const res = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: newUsername, password: newPassword, role: newRole }) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { setUserMsg(`Create failed: ${data.error || res.status}`); return }
    setUserMsg("User created.")
    setNewUsername(""); setNewPassword(""); setNewRole("audio_trainer")
    await loadUsers()
  }
  async function saveUserEdit() {
    if (!editUser) return
    setUserMsg("")
    const payload: any = { username: editUser.username, role: editUser.role, active: editUser.active }
    if (editPassword) payload.password = editPassword
    const res = await fetch(`/api/admin/users/${encodeURIComponent(editUser.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { setUserMsg(`Update failed: ${data.error || res.status}`); return }
    setUserMsg("User updated.")
    setEditUser(null); setEditPassword("")
    await loadUsers()
  }
  async function toggleActive(u: User) {
    setUserMsg("")
    const res = await fetch(`/api/admin/users/${encodeURIComponent(u.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !u.active }) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { setUserMsg(`Update failed: ${data.error || res.status}`); return }
    await loadUsers()
  }

  const selectedKey = selected ? keyOf(lang, selected.kind, selected.id) : ""
  const selectedEntry = selectedKey ? entries[selectedKey] : undefined
  const selectedSubs = selectedKey ? (submissions[selectedKey] || []) : []

  if (!authChecked) return <div className="py-10 text-center text-gray-500">Checking session...</div>
  if (!authUser) return null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin</h1>
          <p className="mt-1 text-gray-600">
            {isAdmin ? "System Admin: manage users and review/select audio submissions." : "Audio Trainer: record or upload up to 4 voice samples per word/sentence for review."}
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">{isAdmin ? "System Admin" : "Audio Trainer"}</span>
          <span className="text-gray-500">Signed in as <span className="font-medium text-gray-800">{authUser.username}</span></span>
          <button onClick={logout} className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-700 hover:bg-gray-50">Log out</button>
        </div>
      </div>

      {isAdmin && (
        <div className="flex gap-2">
          <button onClick={() => setTab("audio")} className={`rounded-lg px-3 py-2 text-sm font-medium ${tab==="audio" ? "bg-st-green text-white" : "bg-gray-100 text-gray-700"}`}>Audio Review</button>
          <button onClick={() => setTab("users")} className={`rounded-lg px-3 py-2 text-sm font-medium ${tab==="users" ? "bg-st-green text-white" : "bg-gray-100 text-gray-700"}`}>User Management</button>
        </div>
      )}

      {tab === "users" && isAdmin ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-gray-900">Create User</h2>
            <form onSubmit={createUser} className="mt-4 space-y-3">
              <label className="block text-sm"><span className="mb-1 block text-gray-700">Username</span><input value={newUsername} onChange={e=>setNewUsername(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2" required /></label>
              <label className="block text-sm"><span className="mb-1 block text-gray-700">Password</span><input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2" required /></label>
              <label className="block text-sm"><span className="mb-1 block text-gray-700">Role</span>
                <select value={newRole} onChange={e=>setNewRole(e.target.value as Role)} className="w-full rounded-lg border border-gray-300 px-3 py-2">
                  <option value="audio_trainer">Audio Trainer</option>
                  <option value="system_admin">System Admin</option>
                </select>
              </label>
              <button type="submit" className="rounded-lg bg-st-green px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Create user</button>
            </form>

            {editUser && (
              <div className="mt-6 border-t border-gray-200 pt-4">
                <h3 className="font-semibold text-gray-900">Edit User: {editUser.username}</h3>
                <div className="mt-3 space-y-3">
                  <label className="block text-sm"><span className="mb-1 block text-gray-700">Username</span><input value={editUser.username} onChange={e=>setEditUser({...editUser, username: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
                  <label className="block text-sm"><span className="mb-1 block text-gray-700">New password (leave blank to keep)</span><input type="password" value={editPassword} onChange={e=>setEditPassword(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
                  <label className="block text-sm"><span className="mb-1 block text-gray-700">Role</span>
                    <select value={editUser.role} onChange={e=>setEditUser({...editUser, role: e.target.value as Role})} className="w-full rounded-lg border border-gray-300 px-3 py-2">
                      <option value="audio_trainer">Audio Trainer</option>
                      <option value="system_admin">System Admin</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={editUser.active} onChange={e=>setEditUser({...editUser, active: e.target.checked})} /> Active</label>
                  <div className="flex gap-2">
                    <button onClick={saveUserEdit} className="rounded-lg bg-st-green px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Save</button>
                    <button onClick={()=>{setEditUser(null); setEditPassword("")}} className="rounded-lg border border-gray-300 px-4 py-2 text-sm">Cancel</button>
                  </div>
                </div>
              </div>
            )}
            {userMsg && <div className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">{userMsg}</div>}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-gray-900">Users</h2>
            <div className="mt-4 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600"><tr><th className="px-3 py-2">Username</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Actions</th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-t border-gray-100">
                      <td className="px-3 py-2 font-medium text-gray-900">{u.username}</td>
                      <td className="px-3 py-2 text-gray-700">{u.role === "system_admin" ? "System Admin" : "Audio Trainer"}</td>
                      <td className="px-3 py-2">{u.active ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">active</span> : <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">suspended</span>}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-2">
                          <button onClick={()=>{setEditUser(u); setEditPassword(""); setUserMsg("")}} className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">Edit</button>
                          <button onClick={()=>toggleActive(u)} className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">{u.active ? "Suspend" : "Reactivate"}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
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
                {filtered.length} {kind}s {query ? `(filtered)` : ""} · {Object.values(entries).filter(e => e.kind === kind).length} active override(s)
              </div>
              <div className="max-h-[70vh] overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-gray-50 text-gray-600"><tr><th className="px-3 py-2">Target</th><th className="px-3 py-2">Source</th><th className="px-3 py-2">Submissions</th><th className="px-3 py-2">Action</th></tr></thead>
                  <tbody>
                    {filtered.slice(0, 400).map((item) => {
                      const k = keyOf(lang, item.kind, item.id)
                      const has = !!entries[k]
                      const subs = submissions[k] || []
                      const active = selected?.id === item.id && selected?.kind === item.kind
                      return (
                        <tr key={item.id} className={`border-t border-gray-100 ${active ? "bg-st-green/5" : ""}`}>
                          <td className="px-3 py-2"><div className="font-medium text-gray-900">{item.target}</div><div className="text-xs text-gray-400">{item.id} · {item.category}</div></td>
                          <td className="px-3 py-2 text-gray-700">{item.source}</td>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1">
                              {has && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">active</span>}
                              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{subs.length}/4</span>
                            </div>
                          </td>
                          <td className="px-3 py-2"><button onClick={() => selectItem(item)} className="rounded-md border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">Open</button></td>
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
                <p className="text-gray-500">Select a word/sentence to manage audio.</p>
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
                    <div className="mb-2 text-sm font-medium text-gray-700">Current active playback</div>
                    <div className="flex items-center gap-3">
                      <SpeakButton text={selected.target} lang={lang} audioId={selected.id} kind={selected.kind} />
                      <span className="text-xs text-gray-500">{selectedEntry ? `Active override (${new Date(selectedEntry.updatedAt).toLocaleString()})` : "Default TTS/fallback"}</span>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border border-gray-200 p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium text-gray-700">Submitted voice samples</div>
                      <div className="text-xs text-gray-500">{selectedSubs.length}/4</div>
                    </div>
                    {selectedSubs.length === 0 ? (
                      <p className="text-sm text-gray-500">No submissions yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedSubs.map((sub, i) => (
                          <div key={sub.sid} className={`rounded-lg border p-2 ${selectedEntry?.selectedSubmissionId === sub.sid ? "border-green-400 bg-green-50" : "border-gray-200"}`}>
                            <div className="mb-1 flex items-center justify-between gap-2 text-xs text-gray-600">
                              <span>Voice {i + 1} · {sub.uploadedByName} · {new Date(sub.createdAt).toLocaleString()}</span>
                              {selectedEntry?.selectedSubmissionId === sub.sid && <span className="font-medium text-green-700">Active</span>}
                            </div>
                            <audio controls src={`/api/audio/resolve-submission?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(selected.id)}&kind=${encodeURIComponent(selected.kind)}&sid=${encodeURIComponent(sub.sid)}`} className="w-full" />
                            {/* Fallback: use blob via object URL not available; serve via file endpoint below */}
                            {(isAdmin || (isTrainer && sub.uploadedBy === authUser.id && selectedEntry?.selectedSubmissionId !== sub.sid)) && (
                              <div className="mt-2 flex gap-2">
                                {isAdmin && <button onClick={() => selectAsActive(sub)} className="rounded bg-st-green px-2 py-1 text-xs font-medium text-white hover:bg-green-700">Set as active</button>}
                                <button onClick={() => deleteSubmission(sub)} className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50">{isTrainer ? "Delete my sample" : "Delete sample"}</button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-gray-400">System Admin listens to submissions and selects the one to make active.</p>
                  </div>

                  <div className="space-y-3 rounded-lg border border-gray-200 p-3">
                    <div className="text-sm font-medium text-gray-700">{isTrainer ? "Record / upload submission" : "Record / upload (admin direct submission)"}</div>
                    {isTrainer && selectedSubs.length >= 4 ? (
                      <p className="text-sm text-amber-700">This item already has 4 submissions. Wait for System Admin review.</p>
                    ) : (
                      <>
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
                              <button onClick={submitDraft} disabled={!draftBlob} className="rounded-lg bg-st-green px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">Submit voice sample</button>
                              <button onClick={() => { if (draftUrl) URL.revokeObjectURL(draftUrl); setDraftUrl(null); setDraftBlob(null); setDraftName("") }} className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">Discard draft</button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                    {isTrainer && <p className="text-xs text-gray-500">Audio trainers can submit up to 4 samples per item, and can delete/replace their own unreviewed submissions. Only System Admin can select the active voice.</p>}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button onClick={() => deleteOverride(selected)} disabled={!selectedEntry} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">Delete active override</button>
                      {selectedEntry && <span className="text-xs text-gray-500">Active file: {selectedEntry.file}</span>}
                    </div>
                  )}

                  {status && <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">{status}</div>}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
