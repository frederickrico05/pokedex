import { Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSession } from './lib/auth'
import { supabase } from './lib/supabase'
import { Pokeball, Splash } from './Pokeball'

const NAV = [
  { to: '/', icon: '📕', label: 'Pokédex' },
  { to: '/raids', icon: '⚔️', label: 'Raids & events' },
  { to: '/teams', icon: '🎯', label: 'Teams & goals' },
  { to: '/pvp', icon: '🏆', label: 'PvP rankings' },
  { to: '/leaderboard', icon: '🥇', label: 'Leaderboard' },
  { to: '/types', icon: '🔥', label: 'Type chart' },
  { to: '/profile', icon: '🧢', label: 'My profile & import' },
]
const SOURCES = [
  ['PokéAPI', 'https://pokeapi.co', 'Species and artwork'],
  ['PvPoke', 'https://pvpoke.com', 'GO stats and PvP rankings'],
  ['PokeMiners', 'https://github.com/PokeMiners/game_masters', 'Raid move data'],
  ['LeekDuck', 'https://leekduck.com', 'Raids and events'],
  ['ScrapedDuck', 'https://github.com/bigfoott/ScrapedDuck', 'LeekDuck data feed'],
]

function Drawer({ close }: { close: () => void }) {
  const email = useSession()?.user.email
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc) }
  }, [close])

  return (
    <motion.div className="fixed inset-0 z-30 bg-black/60" onClick={close}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.aside
        role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.stopPropagation()}
        className="flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r-4 border-dex-red bg-dex-panel"
        initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      >
        <div className="flex items-center gap-3 bg-dex-red p-4">
          <Pokeball size={40} />
          <span className="font-display text-xs">POKÉDEX GO</span>
          <button autoFocus onClick={close} aria-label="Close menu" className="ml-auto h-11 w-11 text-xl">✕</button>
        </div>
        <nav className="space-y-1 p-3">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={close}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 font-bold ${isActive ? 'bg-dex-red' : 'hover:bg-dex-dark'}`}>
              <span aria-hidden>{n.icon}</span>{n.label}
            </NavLink>
          ))}
          {!('Capacitor' in window) && (
            <Link to="/download" onClick={close} className="flex items-center gap-3 rounded-xl px-3 py-3 font-bold hover:bg-dex-dark">
              <span aria-hidden>⬇️</span>Get the Android app
            </Link>
          )}
        </nav>
        <div className="border-t border-white/10 p-4 text-sm">
          <h2 className="mb-2 font-display text-[10px] text-dex-lens">DATA SOURCES</h2>
          {SOURCES.map(([name, url, what]) => (
            <a key={name} href={url} target="_blank" rel="noreferrer" className="block py-1">
              {name} <span className="text-xs text-white/50">· {what}</span>
            </a>
          ))}
        </div>
        <div className="mt-auto border-t border-white/10 p-4">
          <p className="truncate text-xs text-white/50">{email}</p>
          <button onClick={() => supabase?.auth.signOut()} className="mt-2 w-full rounded-xl bg-dex-dark py-3 text-sm font-bold">
            Sign out
          </button>
          <p className="mt-3 text-[11px] text-white/40">A free fan project, not affiliated with Nintendo, Niantic or Scopely.</p>
        </div>
      </motion.aside>
    </motion.div>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [close] = useState(() => () => setOpen(false))
  return (
    <>
      <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b-4 border-dex-red bg-dex-dark/95 px-3 backdrop-blur">
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}
          className="grid h-11 w-11 place-items-center text-2xl">☰</button>
        <Link to="/" className="flex items-center gap-2">
          <span className="h-6 w-6 rounded-full border-[3px] border-white bg-dex-lens shadow-[0_0_12px_var(--color-dex-lens)]" />
          <span className="font-display text-xs">POKÉDEX GO</span>
        </Link>
      </header>
      {/* Fade between pages; opening a Pokémon keeps the grid mounted underneath. */}
      <motion.div key={pathname.startsWith('/pokemon') ? '/' : pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Suspense fallback={<Splash />}>
          <Outlet />
        </Suspense>
      </motion.div>
      <AnimatePresence>{open && <Drawer close={close} />}</AnimatePresence>
    </>
  )
}
