import { lazy, memo, Suspense, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, Navigate, Outlet, Route, Routes, useMatch } from 'react-router-dom'
import { Splash } from './Pokeball'
import Layout from './Layout'
import Login from './Login'
import Types from './Types'
import { useSession } from './lib/auth'
import { GlideSelect } from './GlideSelect'
import { art } from './lib/art'
import pokemon from './data/pokemon.json'
import { TYPES } from './lib/types'
import { TypeBadge } from './TypeBadge'

// Loaded on first visit: they carry the Pokémon GO data, which the grid doesn't need.
const Detail = lazy(() => import('./Detail'))
const Profile = lazy(() => import('./Profile'))
const Pvp = lazy(() => import('./Pvp'))
const Raids = lazy(() => import('./Raids'))
const Teams = lazy(() => import('./Teams'))

const GENS = [...new Set(pokemon.map((p) => p.gen))]

// Memoized: typing in the search box shouldn't re-render every card.
const Card = memo(function Card({ p }: { p: (typeof pokemon)[number] }) {
  return (
    <motion.div whileHover={{ y: -4 }} className="card rounded-2xl bg-dex-panel p-3 [content-visibility:auto] [contain-intrinsic-size:auto_13rem]">
      <Link to={`/pokemon/${p.id}`} className="block">
        <span className="text-xs text-white/50">#{String(p.id).padStart(4, '0')}</span>
        <motion.img layoutId={`art-${p.id}`} src={art(p.id)} alt="" loading="lazy" className="mx-auto h-24 w-24 object-contain sm:h-28 sm:w-28" />
        <div className="mt-1 text-sm font-semibold capitalize">{p.name}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {p.types.map((t) => <TypeBadge key={t} t={t} />)}
        </div>
      </Link>
    </motion.div>
  )
})

export function Home() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [gen, setGen] = useState('')
  const open = useMatch('/pokemon/:id')?.params.id

  const list = useMemo(
    () => pokemon.filter((p) =>
      p.name.includes(q.toLowerCase()) && (!type || p.types.includes(type)) && (!gen || p.gen === +gen)),
    [q, type, gen],
  )

  return (
    <div className="mx-auto max-w-6xl p-3">
      <div className="sticky top-14 z-[5] -mx-3 mb-3 bg-dex-dark/95 px-3 py-2 backdrop-blur">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Pokémon…"
            aria-label="Search Pokémon"
            className="min-w-0 flex-1 rounded-xl bg-dex-panel px-4 py-3 outline-none focus:ring-2 focus:ring-dex-lens"
          />
          <GlideSelect
            label="Type"
            value={type}
            onChange={setType}
            options={[{ value: '', label: 'All types' }, ...TYPES.map((t) => ({ value: t, label: t }))]}
            className="rounded-xl bg-dex-panel sm:w-40"
          />
          <GlideSelect
            label="Generation"
            value={gen}
            onChange={setGen}
            options={[{ value: '', label: 'All generations' }, ...GENS.map((g) => ({ value: String(g), label: `Gen ${g}` }))]}
            className="rounded-xl bg-dex-panel sm:w-48"
          />
        </div>
        <p className="mt-2 text-xs text-white/50">{list.length} Pokémon</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((p) => <Card key={p.id} p={p} />)}
      </div>

      <AnimatePresence>
        {open && <Suspense key={open}><Detail id={+open} /></Suspense>}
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
          <Route path="/teams" element={<Teams />} />
          <Route path="/pvp" element={<Pvp />} />
          <Route path="/types" element={<Types />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Route>
    </Routes>
  )
}
