import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useMatch } from 'react-router-dom'
import { Splash } from './Pokeball'
import Landing from './Landing'
import Layout from './Layout'
import Login from './Login'
import Types from './Types'
import SpringCheck from './components/SpringCheck'
import { useSession } from './lib/auth'
import { notifyOn, schedulePhone } from './lib/notify'
import { useCollection } from './lib/useCollection'
import { GlideSelect } from './GlideSelect'
import { art } from './lib/art'
import pokemon from './data/pokemon.json'
import { TYPES } from './lib/types'
import { TypeBadge } from './TypeBadge'
import { useT } from './lib/i18n'

// Loaded on first visit: they carry the Pokémon GO data, which the grid doesn't need.
const Settings = lazy(() => import('./Settings'))
const Leaderboard = lazy(() => import('./Leaderboard'))
const Detail = lazy(() => import('./Detail'))
const Profile = lazy(() => import('./Profile'))
const Pvp = lazy(() => import('./Pvp'))
const Raids = lazy(() => import('./Raids'))
const Teams = lazy(() => import('./Teams'))

const GENS = [...new Set(pokemon.map((p) => p.gen))]

// Memoized: typing in the search box shouldn't re-render every card.
const Card = memo(function Card({ p, caught, onToggle }: { p: (typeof pokemon)[number]; caught: boolean; onToggle: (id: number) => void }) {
  return (
    <motion.div whileHover={{ y: -4 }} className="card relative rounded-2xl bg-dex-panel p-3 transition-shadow hover:shadow-lg [content-visibility:auto] [contain-intrinsic-size:auto_13rem]">
      <SpringCheck
        label="" strike="none" boxSize={28} boxRadius={14} fillColor="#e3350d" checkColor="#ffffff"
        checked={caught} onChange={() => onToggle(p.id)} ariaLabel={`Caught ${p.name}`}
        className="!absolute right-2 top-0 z-[1] !gap-0"
      />
      <Link to={`/pokemon/${p.id}`} className="block">
        <span className="text-xs text-dex-text/50">#{String(p.id).padStart(4, '0')}</span>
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
  const t = useT()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [gen, setGen] = useState('')
  const [missing, setMissing] = useState(false)
  const { data, toggle } = useCollection(useSession()?.user.id)
  // A stable callback that still calls the latest toggle, so memoized cards don't re-render.
  const latest = useRef(toggle)
  latest.current = toggle
  const onToggle = useCallback((id: number) => latest.current(id, 'caught'), [])
  const caught = Object.values(data).filter((f) => f.caught).length
  const open = useMatch('/pokemon/:id')?.params.id

  const list = useMemo(
    () => pokemon.filter((p) =>
      p.name.includes(q.toLowerCase()) && (!type || p.types.includes(type)) && (!gen || p.gen === +gen) && (!missing || !data[p.id]?.caught)),
    [q, type, gen, missing, data],
  )

  return (
    <div className="mx-auto max-w-6xl p-3">
      <div className="sticky top-14 z-[5] -mx-3 mb-3 bg-dex-dark/95 px-3 py-2 backdrop-blur">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('common.search')}
            aria-label={t('common.search')}
            className="col-span-2 min-w-0 flex-1 rounded-xl bg-dex-panel px-4 py-3 outline-none ring-1 ring-dex-text/10 focus:ring-2 focus:ring-dex-lens"
          />
          <GlideSelect
            label="Type"
            value={type}
            onChange={setType}
            options={[{ value: '', label: t('home.types') }, ...TYPES.map((x) => ({ value: x, label: x }))]}
            className="rounded-xl bg-dex-panel ring-1 ring-dex-text/10 sm:w-40"
          />
          <GlideSelect
            label="Generation"
            value={gen}
            onChange={setGen}
            options={[{ value: '', label: t('home.gens') }, ...GENS.map((g) => ({ value: String(g), label: `Gen ${g}` }))]}
            className="rounded-xl bg-dex-panel ring-1 ring-dex-text/10 sm:w-48"
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xs text-dex-text/50">{t('home.count', { n: list.length, c: caught, t: pokemon.length })}</p>
          <button onClick={() => setMissing((m) => !m)} aria-pressed={missing}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ring-1 transition ${missing ? 'bg-dex-red text-white ring-dex-red' : 'bg-dex-panel ring-dex-text/15'}`}>
            {t('home.missing')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((p) => <Card key={p.id} p={p} caught={!!data[p.id]?.caught} onToggle={onToggle} />)}
      </div>

      <AnimatePresence>
        {open && <Suspense key={open}><Detail id={+open} flags={data[+open] ?? {}} toggle={toggle} /></Suspense>}
      </AnimatePresence>
    </div>
  )
}

function RequireAuth() {
  const session = useSession()
  const { pathname } = useLocation()
  if (session === undefined) return <Splash />
  if (session) return <Outlet />
  // Visitors get the landing page at the front door; the Android app goes straight to log in.
  return pathname === '/' && !('Capacitor' in window) ? <Landing /> : <Navigate to="/login" replace />
}

export default function App() {
  // The phone's reminders are refreshed from the schedule each time the Android app opens.
  useEffect(() => { if ('Capacitor' in window && notifyOn()) schedulePhone().catch(console.error) }, [])
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/download" element={<Landing />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/raids" element={<Raids />} />
          <Route path="/teams" element={<Teams key="teams" mode="teams" />} />
          <Route path="/goals" element={<Teams key="goals" mode="goals" />} />
          <Route path="/roadmap" element={<Navigate to="/goals" replace />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/pvp" element={<Pvp />} />
          <Route path="/types" element={<Types />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Route>
    </Routes>
  )
}
