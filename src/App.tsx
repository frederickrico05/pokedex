import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, Navigate, Outlet, Route, Routes, useMatch } from 'react-router-dom'
import { Splash } from './Pokeball'
import Login from './Login'
import Profile from './Profile'
import Raids from './Raids'
import Types from './Types'
import { useSession } from './lib/auth'
import Detail from './Detail'
import { art } from './lib/art'
import pokemon from './data/pokemon.json'
import { TYPES, TYPE_COLOR } from './lib/types'
import { useCollection } from './lib/useCollection'

function Home() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [missing, setMissing] = useState(false)
  const session = useSession()
  const { data, toggle } = useCollection(session?.user.id)
  const open = useMatch('/pokemon/:id')?.params.id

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
    <div className="mx-auto max-w-6xl p-4">
      <header className="sticky top-0 z-10 -mx-4 mb-4 border-b-4 border-dex-red bg-dex-dark/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full border-4 border-white bg-dex-lens shadow-[0_0_16px_var(--color-dex-lens)]" />
          <h1 className="font-display text-sm">POKÉDEX GO</h1>
          <Link to="/raids" className="ml-auto text-sm text-dex-lens">Raids</Link>
          <Link to="/types" className="text-sm text-dex-lens">Types</Link>
          <Link to="/profile" className="rounded-full bg-dex-red px-3 py-1 text-sm font-bold">My profile</Link>
          <span className="font-display text-xs text-dex-lens">
            {caught}/{pokemon.length}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Pokémon…"
            className="min-w-0 flex-1 rounded-lg bg-dex-panel px-3 py-2 outline-none focus:ring-2 focus:ring-dex-lens"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-lg bg-dex-panel px-2 py-2 capitalize"
          >
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button
            onClick={() => setMissing((m) => !m)}
            className={`rounded-lg px-3 py-2 ${missing ? 'bg-dex-red' : 'bg-dex-panel'}`}
          >
            Missing only
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((p) => {
          const f = data[p.id] ?? {}
          return (
            <motion.div
              key={p.id}
              whileHover={{ y: -4 }}
              className="card relative rounded-2xl bg-dex-panel p-3"
              style={{ opacity: f.caught ? 1 : 0.55 }}
            >
              <button
                onClick={() => toggle(p.id, 'caught')}
                aria-pressed={!!f.caught}
                aria-label={`${p.name}: mark ${f.caught ? 'not caught' : 'caught'}`}
                className={`absolute right-2 top-2 z-[1] h-7 w-7 rounded-full border-2 ${f.caught ? 'border-white bg-dex-red' : 'border-white/40 bg-dex-dark'}`}
              />
              <Link to={`/pokemon/${p.id}`} className="block">
              <span className="text-xs text-white/50">#{String(p.id).padStart(4, '0')}</span>
              <motion.img layoutId={`art-${p.id}`} src={art(p.id)} alt="" loading="lazy" className="mx-auto h-28 w-28 object-contain" />
              <div className="mt-1 text-sm font-semibold capitalize">{p.name}</div>
              <div className="mt-1 flex gap-1">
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
        })}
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
        <Route path="/raids" element={<Raids />} />
        <Route path="/types" element={<Types />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  )
}
