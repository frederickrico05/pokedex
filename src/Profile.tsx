import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { useSession } from './lib/auth'

const TEAMS = ['mystic', 'valor', 'instinct']

export default function Profile() {
  const session = useSession()
  const nav = useNavigate()
  const [username, setUsername] = useState('')
  const [team, setTeam] = useState('')
  const [isPublic, setPublic] = useState(false)
  const [msg, setMsg] = useState('')
  const uid = session?.user.id

  useEffect(() => {
    if (!supabase || !uid) return
    supabase.from('profiles').select('*').eq('id', uid).maybeSingle().then(({ data }) => {
      if (!data) return
      setUsername(data.username ?? ''); setTeam(data.team ?? ''); setPublic(data.is_public)
    })
  }, [uid])

  if (!supabase) return <Navigate to="/" />
  if (!session) return null

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase!.from('profiles').upsert({
      id: uid, username: username || null, team: team || null, is_public: isPublic,
      updated_at: new Date().toISOString(),
    })
    setMsg(error ? (error.code === '23505' ? 'That username is taken.' : error.message) : 'Saved.')
  }

  return (
    <Shell>
      <p className="mb-3 text-xs text-white/50">{session.user.email}</p>
      <form onSubmit={save} className="space-y-3">
        <input
          value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Trainer name"
          aria-label="Trainer name" pattern="[a-zA-Z0-9_]{3,20}" title="3–20 letters, numbers or _"
          className="w-full rounded-lg bg-dex-dark px-3 py-2 outline-none focus:ring-2 focus:ring-dex-lens"
        />
        <select value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Team"
          className="w-full rounded-lg bg-dex-dark px-3 py-2 capitalize">
          <option value="">No team</option>
          {TEAMS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} />
          Make my collection public
        </label>
        <button className="w-full rounded-lg bg-dex-red py-2 font-bold">Save</button>
      </form>
      {msg && <p role="status" className="mt-3 text-sm text-dex-lens">{msg}</p>}
      <button
        onClick={async () => { await supabase!.auth.signOut(); nav('/') }}
        className="mt-4 w-full rounded-lg bg-dex-dark py-2 text-sm"
      >
        Sign out
      </button>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm p-4">
      <Link to="/" className="text-dex-lens">← Dex</Link>
      <div className="mt-4 rounded-2xl border-4 border-dex-red bg-dex-panel p-5">{children}</div>
    </div>
  )
}
