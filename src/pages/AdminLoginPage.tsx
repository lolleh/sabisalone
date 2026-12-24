import { useState } from "react"
import { useNavigate } from "react-router-dom"

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.error === "invalid-credentials") setError("Invalid username or password.")
        else if (data.error === "account-suspended") setError("This account is suspended. Contact a System Admin.")
        else setError("Login failed.")
        return
      }
      navigate("/admin", { replace: true })
    } catch {
      setError("Login failed.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="px-5 py-10">
      <div className="rounded-2xl border border-st-gold/20 bg-white p-5 shadow-sm">
        <h1 className="text-xl font-extrabold text-st-green">Admin Login</h1>
        <p className="mt-1 text-xs text-st-muted">Sign in to manage pronunciation audio overrides.</p>
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <label className="block text-xs">
            <span className="mb-1 block font-bold text-st-green">Username</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border border-st-green/20 bg-st-cream px-3 py-2 text-sm outline-none focus:border-st-green"
              autoComplete="username"
              required
            />
          </label>
          <label className="block text-xs">
            <span className="mb-1 block font-bold text-st-green">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-st-green/20 bg-st-cream px-3 py-2 text-sm outline-none focus:border-st-green"
              autoComplete="current-password"
              required
            />
          </label>
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-st-red">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-st-green px-4 py-2.5 text-sm font-bold text-st-cream hover:bg-st-green-2 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-[10px] text-st-muted">System Admin and Audio Trainer accounts can sign in here. (Default seeded admin can be set with <code>SABISALONE_ADMIN_USER</code> / <code>SABISALONE_ADMIN_PASSWORD</code> before first user setup.)</p>
      </div>
    </div>
  )
}
