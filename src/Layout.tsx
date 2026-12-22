import { Suspense, useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Book02Icon, FireIcon, Logout01Icon, Menu01Icon, Medal01Icon,
  Settings01Icon, Sword01Icon, Target01Icon, UserGroupIcon, UserIcon, Award01Icon,
} from '@hugeicons/core-free-icons'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Drawer from './components/Drawer'
import LanguageMenu from './components/LanguageMenu'
import ThemeToggle from './components/ThemeToggle'
import { useSession } from './lib/auth'
import { useT, type Key } from './lib/i18n'
import { supabase } from './lib/supabase'
import { Pokeball, Splash } from './Pokeball'

type Item = { to: string; icon: typeof Book02Icon; label: Key }
const GROUPS: { title: Key; items: Item[] }[] = [
  { title: 'nav.explore', items: [
    { to: '/', icon: Book02Icon, label: 'nav.pokedex' },
    { to: '/types', icon: FireIcon, label: 'nav.types' },
  ] },
  { title: 'nav.play', items: [
    { to: '/raids', icon: Sword01Icon, label: 'nav.raids' },
    { to: '/pvp', icon: Medal01Icon, label: 'nav.pvp' },
    { to: '/leaderboard', icon: Award01Icon, label: 'nav.leaderboard' },
  ] },
  { title: 'nav.plan', items: [
    { to: '/teams', icon: UserGroupIcon, label: 'nav.teams' },
    { to: '/goals', icon: Target01Icon, label: 'nav.goals' },
  ] },
  { title: 'nav.account', items: [
    { to: '/profile', icon: UserIcon, label: 'nav.profile' },
    { to: '/settings', icon: Settings01Icon, label: 'nav.settings' },
  ] },
]

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <Pokeball size={30} />
      <span className={`whitespace-nowrap font-display text-[11px] leading-none ${compact ? 'hidden sm:inline' : ''}`}>POKÉDEX GO</span>
    </Link>
  )
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT()
  const { pathname } = useLocation()
  // One highlight per menu: the sidebar and the drawer are both in the page, so they can't share it.
  const pill = useId()
  return (
    <nav aria-label={t('nav.main')} className="space-y-5 p-3">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <h2 className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-dex-text/45">{t(g.title)}</h2>
          {g.items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={onNavigate}
              className={({ isActive }) => {
                // The Pokédex also owns /pokemon/:id.
                const on = n.to === '/' ? isActive || pathname.startsWith('/pokemon') : isActive
                return `relative block rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-200 ${on ? 'text-dex-red' : 'text-dex-text/75 hover:bg-dex-text/5 hover:text-dex-text'}`
              }}>
              {({ isActive }) => {
                const on = n.to === '/' ? isActive || pathname.startsWith('/pokemon') : isActive
                return (
                  <>
                    {on && <motion.span layoutId={pill} aria-hidden className="absolute inset-0 rounded-xl bg-dex-red/10"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                    <span className="relative flex items-center gap-3"><HugeiconsIcon icon={n.icon} size={20} />{t(n.label)}</span>
                  </>
                )
              }}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  )
}

function Account() {
  const t = useT()
  const email = useSession()?.user.email ?? ''
  return (
    <div className="mt-auto flex items-center gap-3 border-t border-dex-text/10 p-4">
      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-dex-red text-sm font-bold uppercase">{email[0]}</span>
      <p className="min-w-0 flex-1 truncate text-xs text-dex-text/60">{email}</p>
      <button onClick={() => supabase?.auth.signOut()} aria-label={t('nav.signout')} title={t('nav.signout')}
        className="grid h-9 w-9 place-items-center rounded-lg text-dex-text/60 hover:bg-dex-text/10 hover:text-dex-text">
        <HugeiconsIcon icon={Logout01Icon} size={18} />
      </button>
    </div>
  )
}

function AppDrawer({ close }: { close: () => void }) {
  return (
    <Drawer close={close} brand={<Brand />}>
      <NavList onNavigate={close} />
      <Account />
    </Drawer>
  )
}

export default function Layout() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const email = useSession()?.user.email ?? ''
  const [close] = useState(() => () => setOpen(false))
  return (
    <>
      {/* Wide screens keep the menu on the side; phones get a drawer. */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col overflow-y-auto border-r border-dex-text/10 bg-dex-panel lg:flex">
        <div className="flex h-14 items-center px-5"><Brand /></div>
        <NavList />
        <Account />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-dex-text/10 bg-dex-dark/85 px-3 backdrop-blur">
          <button onClick={() => setOpen(true)} aria-label={t('nav.open')} aria-expanded={open}
            className="grid h-10 w-10 place-items-center rounded-xl hover:bg-dex-text/10 lg:hidden"><HugeiconsIcon icon={Menu01Icon} size={22} /></button>
          <div className="lg:hidden"><Brand compact /></div>
          <div className="ml-auto flex items-center gap-1">
            <LanguageMenu />
            <ThemeToggle />
            <Link to="/profile" aria-label={t('nav.profile')} title={t('nav.profile')}
              className="grid h-9 w-9 place-items-center rounded-full bg-dex-red text-sm font-bold uppercase">{email[0]}</Link>
          </div>
        </header>
        {/* Fade between pages; opening a Pokémon keeps the grid mounted underneath. */}
        <motion.div key={pathname.startsWith('/pokemon') ? '/' : pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Suspense fallback={<Splash />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </div>
      <AnimatePresence>{open && <AppDrawer close={close} />}</AnimatePresence>
    </>
  )
}
