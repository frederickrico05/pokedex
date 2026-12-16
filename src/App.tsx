import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, Navigate, Outlet, Route, Routes, useMatch } from 'react-router-dom'
import { Splash } from './Pokeball'
import Layout from './Layout'
import Login from './Login'
import Profile from './Profile'
import Raids from './Raids'
import Types from './Types'
import { useSession } from './lib/auth'
import SpringCheck from './components/SpringCheck'
import Detail from './Detail'
import { GlideSelect } from './GlideSelect'
import { art } from './lib/art'
import pokemon from './data/pokemon.json'
import { TYPES, TYPE_COLOR } from './lib/types'
import { useCollection } from './lib/useCollection'

// Memoized: without this, one catch re-renders all 1025 cards.
const Card = memo(function Card({ p, caught, onToggle }: { p: (typeof pokemon)[number]; caught: boolean; onToggle: (id: number) => void }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="card relative rounded-2xl bg-dex-panel p-3"
      style={{ opacity: caught ? 1 : 0.55 }}
    >
      <SpringCheck
        label="" strike="none" boxSize={28} boxRadius={14} fillColor="#e3350d" checkColor="#ffffff"
        checked={caught} onChange={() => onToggle(p.id)}
        ariaLabel={`Caught ${p.name}`}
        className="!absolute right-2 top-0 z-[1] !gap-0"
      />
      <Link to={`/pokemon/${p.id}`} className="block">
      <span className="text-xs text-white/50">#{String(p.id).padStart(4, '0')}</span>
      <motion.img layoutId={`art-${p.id}`} src={art(p.id)} alt="" loading="lazy" className="mx-auto h-24 w-24 object-contain sm:h-28 sm:w-28" />
      <div className="mt-1 text-sm font-semibold capitalize">{p.name}</div>
      <div className="mt-1 flex flex-wrap gap-1">
        {p.types.map((t) => (
          <span
            key={t}
            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-black"
            style={{ background: TYPE_COLOR[t] }}
          >
            {t}
          </span>
        ))}
      </div>
      </Link>
    </motion.div>
  )
})

export function Home() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [missing, setMissing] = useState(false)
  const session = useSession()
  const { data, toggle } = useCollection(session?.user.id)
  const open = useMatch('/pokemon/:id')?.params.id
  // A stable callback that still calls the latest toggle, so memoized cards don't re-render.
  const latest = useRef(toggle)
  latest.current = toggle
  const onToggle = useCallback((id: number) => latest.current(id, 'caught'), [])

  const list = useMemo(
    () =>
      pokemon.filter(
        (p) =>
          p.name.includes(q.toLowerCase()) &&
          (!type || p.types.includes(type)) &&
          (!missing || !data[p.id]?.caught),
      ),
    [q, type, missing, data],
  )
  const caught = Object.values(data).filter((f) => f.caught).length

  return (
    <div className="mx-auto max-w-6xl p-3">
      <div className="sticky top-14 z-[5] -mx-3 mb-3 bg-dex-dark/95 px-3 py-2 backdrop-blur">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Pokémon…"
            aria-label="Search Pokémon"
            className="col-span-2 min-w-0 flex-1 rounded-xl bg-dex-panel px-4 py-3 outline-none focus:ring-2 focus:ring-dex-lens"
          />
          <GlideSelect
            label="Type"
            value={type}
            onChange={setType}
            options={[{ value: '', label: 'All types' }, ...TYPES.map((t) => ({ value: t, label: t }))]}
            className="rounded-xl bg-dex-panel sm:w-40"
          />
          <button
            onClick={() => setMissing((m) => !m)}
            aria-pressed={missing}
            className={`rounded-xl px-3 py-2.5 ${missing ? 'bg-dex-red' : 'bg-dex-panel'}`}
          >
            Missing only
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded bg-dex-panel">
            <div className="h-full bg-dex-lens" style={{ width: `${(caught / pokemon.length) * 100}%` }} />
          </div>
          <span className="font-display text-[10px] text-dex-lens">{caught}/{pokemon.length}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((p) => (
          <Card key={p.id} p={p} caught={!!data[p.id]?.caught} onToggle={onToggle} />
        ))}
      </div>

      <AnimatePresence>
        {open && <Detail key={open} id={+open} flags={data[+open] ?? {}} toggle={toggle} />}
      </AnimatePresence>
    </div>
  )
}

function RequireAuth() {
  const session = useSession()
  if (session === undefined) return <Splash />
  return session ? <Outlet /> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/raids" element={<Raids />} />
          <Route path="/types" element={<Types />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Route>
    </Routes>
  )
}
