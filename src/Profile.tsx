import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import { ivPercent, parseExport, type Mon } from './lib/csv'
import { supabase } from './lib/supabase'
import { useCollection } from './lib/useCollection'
import Reminders from './Reminders'
import { GlideSelect } from './GlideSelect'
import SwipeToast from './components/SwipeToast'
import { Pokeball } from './Pokeball'

const TEAMS: Record<string, string> = { mystic: '#3b82f6', valor: '#ef4444', instinct: '#facc15' }
const NAMES = new Map(pokemon.map((p) => [p.name, p.id]))

const GENS = [...new Set(pokemon.map((p) => p.gen))]

const card = 'rounded-2xl bg-dex-panel p-5'
const field = 'w-full rounded-lg bg-dex-dark px-3 py-2 outline-none focus:ring-2 focus:ring-dex-lens'

export default function Profile() {
  const session = useSession()
  const uid = session?.user.id
  const nav = useNavigate()
  const { data, markCaught } = useCollection(uid)
  const [isPublic, setPublic] = useState(false)
  const [username, setUsername] = useState('')
  const [team, setTeam] = useState('')
  const [mons, setMons] = useState<Mon[]>([])
  const [msg, setMsg] = useState('')
  const [importMsg, setImport] = useState<{ id: number; ok: boolean; text: string } | null>(null)
  // A new id restarts the toast and its timer, even for a repeated message.
  const setImportMsg = (text: string | null, ok = false) => setImport(text === null ? null : { id: Date.now(), ok, text })
  const [dragging, setDragging] = useState(false)

  // A file dropped just outside the box would otherwise make the browser open it and leave the app.
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', stop)
    window.addEventListener('drop', stop)
    return () => { window.removeEventListener('dragover', stop); window.removeEventListener('drop', stop) }
  }, [])

  useEffect(() => {
    if (!supabase || !uid) return
    supabase.from('profiles').select('*').eq('id', uid).maybeSingle().then(({ data }) => {
      if (!data) return
      setUsername(data.username ?? ''); setTeam(data.team ?? ''); setPublic(data.is_public)
    })
    supabase.from('imports').select('mons').eq('user_id', uid).maybeSingle().then(({ data, error }) => {
      if (error) setImportMsg('Import storage is not set up yet (run supabase/imports.sql).')
      else if (data) setMons(data.mons)
    })
  }, [uid])

  if (!session || !supabase) return null

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase!.from('profiles').upsert({
      id: uid, username: username || null, team: team || null, is_public: isPublic,
      updated_at: new Date().toISOString(),
    })
    setMsg(error ? (error.code === '23505' ? 'That username is taken.' : error.message) : 'Saved.')
  }

  const importFile = async (file: File | undefined) => {
    if (!file) return
    if (!/\.csv$/i.test(file.name)) return setImportMsg('Please choose a .csv file.')
    if (file.size > 2_000_000) return setImportMsg('That file is over 2 MB.')
    const found = parseExport(await file.text(), NAMES)
    if (!found.length) return setImportMsg("Couldn't find any Pokémon. Is this a CSV export from Poke Genie?")
    const { error } = await supabase!.from('imports')
      .upsert({ user_id: uid, mons: found, updated_at: new Date().toISOString() })
    if (error) return setImportMsg(`Could not save: ${error.message}`)
    setMons(found)
    markCaught([...new Set(found.map((m) => m.dex))])
    setImportMsg(`Imported ${found.length} Pokémon.`, true)
  }

  const caught = pokemon.filter((p) => data[p.id]?.caught)
  const best = [...mons].sort((a, b) => (ivPercent(b) ?? -1) - (ivPercent(a) ?? -1) || b.cp - a.cp).slice(0, 60)
  const color = TEAMS[team] ?? '#e3350d'

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 rounded-2xl border-4 bg-dex-panel p-5" style={{ borderColor: color }}>
        <Pokeball size={64} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-sm">{username || 'NEW TRAINER'}</h1>
          <p className="mt-2 text-sm capitalize" style={{ color }}>{team ? `Team ${team}` : 'No team yet'}</p>
          <p className="truncate text-xs text-white/50">{session.user.email}</p>
        </div>
      </motion.section>

      <section className="grid grid-cols-3 gap-3 text-center">
        {[['Caught', caught.length], ['Shiny', pokemon.filter((p) => data[p.id]?.shiny).length],
          ['100% IV', mons.filter((m) => ivPercent(m) === 100).length]].map(([label, n]) => (
          <div key={label} className="rounded-2xl bg-dex-panel p-3">
            <div className="font-display text-lg text-dex-lens">{n}</div>
            <div className="mt-1 text-xs text-white/60">{label}</div>
          </div>
        ))}
      </section>

      <section className={`${card} space-y-2`}>
        <h2 className="font-display text-[10px] text-dex-lens">PROGRESS</h2>
        {GENS.map((g) => {
          const have = caught.filter((p) => p.gen === g).length
          const total = pokemon.filter((p) => p.gen === g).length
          return (
            <div key={g} className="flex items-center gap-2 text-xs">
              <span className="w-12 text-white/60">Gen {g}</span>
              <div className="h-2 flex-1 overflow-hidden rounded bg-dex-dark">
                <motion.div className="h-2 rounded bg-dex-lens" initial={{ width: 0 }} animate={{ width: `${(have / total) * 100}%` }} />
              </div>
              <span className="w-16 text-right">{have}/{total}</span>
            </div>
          )
        })}
      </section>

      <Reminders />

      <section className={card}>
        <h2 className="font-display text-[10px] text-dex-lens">MY POKÉMON (OPTIONAL)</h2>
        <p className="mt-2 text-sm text-white/70">
          Upload a CSV of your Pokémon (from Poke Genie, or typed yourself) to see your best IVs and get raid teams
          from them. The app works fine without it. Each upload replaces the last one.
        </p>
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); importFile(e.dataTransfer.files[0]) }}
          className={`mt-3 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-6 text-center transition focus-within:ring-2 focus-within:ring-dex-lens ${dragging ? 'scale-[1.02] border-dex-lens bg-dex-lens/15' : 'border-white/20 hover:border-dex-red hover:bg-dex-red/10'}`}
        >
          <span aria-hidden className="text-3xl">📄</span>
          <span className="font-bold">{dragging ? 'Drop it!' : 'Click to upload or drag your CSV here'}</span>
          <span className="text-xs text-white/50">.csv, up to 2 MB</span>
          <input type="file" accept=".csv,text/csv" className="sr-only"
            onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {best.length > 0 && (
          <>
            <h3 className="mb-2 mt-4 text-sm font-bold">Your best ({best.length} of {mons.length})</h3>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {best.map((m, i) => (
                <li key={i} className="flex items-center gap-2 rounded-lg bg-dex-dark p-2">
                  <img src={art(m.dex)} alt="" loading="lazy" className="h-10 w-10 object-contain" />
                  <div className="min-w-0 text-xs">
                    <div className="truncate font-bold capitalize">{pokemon[m.dex - 1]?.name}</div>
                    <div className="text-white/60">
                      CP {m.cp} · {ivPercent(m) === null ? 'IV ?' : `${ivPercent(m)}%`}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {importMsg && (
        <SwipeToast
          key={importMsg.id} title={importMsg.ok ? 'Import complete' : 'Import problem'} description={importMsg.text}
          icon={<span aria-hidden>{importMsg.ok ? '✅' : '⚠️'}</span>}
          background="#1a1f36" color="#e8ecff" fuseColor={importMsg.ok ? '#3fa9f5' : '#e3350d'}
          duration={6000} onClose={() => setImport(null)}
        />
      )}

      <section className={card}>
        <h2 className="mb-3 font-display text-[10px] text-dex-lens">EDIT TRAINER</h2>
        <form onSubmit={save} className="space-y-3">
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Trainer name"
            aria-label="Trainer name" pattern="[a-zA-Z0-9_]{3,20}" title="3–20 letters, numbers or _" className={field} />
          <GlideSelect label="Team" value={team} onChange={setTeam} className="rounded-lg bg-dex-dark"
            options={[{ value: '', label: 'No team' }, ...Object.keys(TEAMS).map((t) => ({ value: t, label: t }))]} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} />
            Show me on the leaderboard (name, team and counts)
          </label>
          <button className="w-full rounded-lg bg-dex-red py-2 font-bold">Save</button>
        </form>
        {msg && <p role="status" className="mt-3 text-sm text-dex-lens">{msg}</p>}
        <button onClick={async () => { await supabase!.auth.signOut(); nav('/login') }}
          className="mt-4 w-full rounded-lg bg-dex-dark py-2 text-sm">
          Sign out
        </button>
      </section>
    </div>
  )
}
