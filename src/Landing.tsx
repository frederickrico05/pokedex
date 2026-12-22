import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Menu01Icon } from '@hugeicons/core-free-icons'
import { Link, useLocation } from 'react-router-dom'
import detail from '../docs/detail.png'
import pokedex from '../docs/pokedex.png'
import pvp from '../docs/pvp.png'
import raids from '../docs/raids.png'
import teams from '../docs/teams.png'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import { APK } from './lib/links'
import Drawer from './components/Drawer'
import LanguageMenu from './components/LanguageMenu'
import { useT } from './lib/i18n'
import ThemeToggle from './components/ThemeToggle'
import { Pokeball } from './Pokeball'

export { APK }

const FEATURES = [
  ['📕', 'Every Pokémon', 'All 1025 species with Pokémon GO stats, best moves, evolutions and weaknesses.'],
  ['⚔️', 'Raid schedule', 'What’s in raids now and what’s coming, with dates and reminders.'],
  ['🎯', 'Raid teams', 'Recommended counters for each boss, and a team builder of your own.'],
  ['🏆', 'PvP rankings', 'The top picks for Great, Ultra and Master League.'],
  ['✅', 'Catch tracker', 'Tick off what you’ve caught, and join the leaderboard if you like.'],
  ['🔥', 'Type chart', 'See what beats what, using Pokémon GO’s multipliers.'],
]
const SHOTS = [[pokedex, 'Pokédex'], [detail, 'Pokémon details'], [raids, 'Raid schedule'], [teams, 'Raid teams'], [pvp, 'PvP rankings']]
const STEPS = ['Download the APK on your Android phone.', 'Open it, and allow installs from your browser when asked.', 'Log in or create an account.']

const MENU = [['features', 'land.features'], ['screens', 'land.screens'], ['download', 'land.download']] as const
const primary = 'rounded-xl bg-dex-red px-6 py-3 text-center font-bold shadow-lg'
const secondary = 'rounded-xl border-2 border-dex-lens/50 px-6 py-3 text-center font-bold text-dex-lens'
const heading = 'mb-6 text-center font-display text-sm leading-relaxed'
const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } }

export default function Landing() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const session = useSession()
  useEffect(() => {
    if (pathname === '/download') document.getElementById('download')?.scrollIntoView()
  }, [pathname])

  return (
    <div id="top" className="overflow-x-clip">
      <header className="sticky top-0 z-10 border-b border-dex-text/10 bg-dex-dark/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3 sm:gap-6 sm:px-4">
          <button onClick={() => setOpen(true)} aria-label={t('nav.open')} aria-expanded={open}
            className="grid h-10 w-10 place-items-center rounded-xl hover:bg-dex-text/10 sm:hidden"><HugeiconsIcon icon={Menu01Icon} size={22} /></button>
          <a href="#top" className="flex items-center gap-2.5">
            <Pokeball size={32} />
            <span className="whitespace-nowrap font-display text-[11px] sm:text-xs">POKÉDEX GO</span>
          </a>
          <nav aria-label={t('nav.main')} className="hidden gap-6 text-sm font-bold sm:flex">
            {MENU.map(([id, key]) => (
              <a key={id} href={`#${id}`} className="py-3 text-dex-text/70 hover:text-dex-text">{t(key)}</a>
            ))}
          </nav>
          <span className="ml-auto hidden items-center sm:flex"><LanguageMenu /><ThemeToggle /></span>
          <Link to={session ? '/' : '/login'} className="ml-auto rounded-lg bg-dex-red px-3.5 py-2 text-sm font-bold sm:ml-0">
            {session ? t('land.open') : t('land.login')}
          </Link>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <Drawer close={() => setOpen(false)} brand={<span className="flex items-center gap-2.5"><Pokeball size={30} /><span className="font-display text-[11px]">POKÉDEX GO</span></span>}>
            <nav aria-label={t('nav.main')} className="space-y-1 p-3">
              {MENU.map(([id, key]) => (
                <a key={id} href={`#${id}`} onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-3 text-sm font-semibold text-dex-text/80 hover:bg-dex-text/5 hover:text-dex-text">{t(key)}</a>
              ))}
            </nav>
            <div className="mt-2 space-y-4 border-t border-dex-text/10 p-4">
              <Link to={session ? '/' : '/login'} className="block rounded-xl bg-dex-red py-3 text-center font-bold">{session ? t('land.open') : t('land.login')}</Link>
              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-dex-text/45">{t('settings.language')}</span>
                <LanguageMenu wide />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-dex-text/45">{t('settings.theme')}</span>
                <ThemeToggle />
              </div>
            </div>
          </Drawer>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-5xl px-4">
        <section className="relative py-12 text-center sm:py-20">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-72 w-72 rounded-full bg-dex-red/30 blur-3xl" />
          <div className="mb-4 flex justify-center gap-2">
            {[1, 25, 4, 7].map((id, i) => (
              <motion.img key={id} src={art(id)} alt="" className="h-16 w-16 object-contain sm:h-24 sm:w-24"
                animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.3 }} />
            ))}
          </div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="font-display text-xl leading-relaxed sm:text-3xl">
            YOUR POKÉMON GO<br />COMPANION
          </motion.h1>
          <p className="mx-auto mt-4 max-w-md text-dex-text/70">
            Look up any Pokémon, plan your raids and pick your best team. Free, on the web and on Android.
          </p>
          <div className="mx-auto mt-8 flex max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link to="/login" className={primary}>Open the Pokédex</Link>
            <a href="#download" className={secondary}>Get the Android app</a>
          </div>
        </section>

        <section id="features" className="scroll-mt-28 py-8">
          <h2 className={heading}>WHAT’S INSIDE</h2>
          <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {FEATURES.map(([icon, title, text]) => (
              <motion.li key={title} {...reveal} whileHover={{ y: -4 }} className="rounded-2xl bg-dex-panel p-5">
                <span aria-hidden className="text-2xl">{icon}</span>
                <h3 className="mt-2 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-dex-text/60">{text}</p>
              </motion.li>
            ))}
          </ul>
        </section>

        <section id="screens" className="scroll-mt-28 py-8">
          <h2 className={heading}>TAKE A LOOK</h2>
          <ul className="flex snap-x gap-4 overflow-x-auto pb-4">
            {SHOTS.map(([src, label]) => (
              <li key={label} className="w-52 shrink-0 snap-center">
                <img src={src} alt={`${label} screen`} loading="lazy" className="rounded-2xl border-4 border-dex-panel" />
                <p className="mt-2 text-center text-xs text-dex-text/60">{label}</p>
              </li>
            ))}
          </ul>
        </section>

        <motion.section {...reveal} id="download" className="my-8 scroll-mt-28 rounded-3xl bg-dex-panel p-6 text-center shadow-xl ring-1 ring-dex-text/10">
          <h2 className={heading}>DOWNLOAD FOR ANDROID</h2>
          <a href={APK} className={`${primary} inline-block`}>⬇ Download APK</a>
          <p className="mt-2 text-xs text-dex-text/50">About 5 MB · free · Android 7 or newer</p>
          <ol className="mx-auto mt-5 max-w-sm list-decimal space-y-1 pl-5 text-left text-sm text-dex-text/70">
            {STEPS.map((s) => <li key={s}>{s}</li>)}
          </ol>
          <p className="mt-4 text-sm text-dex-text/60">
            On iPhone or a computer, <Link to="/login" className="text-dex-lens">use the website</Link>.
          </p>
        </motion.section>
      </main>

      <footer className="p-6 text-center text-xs text-dex-text/40">
        A free fan project, not affiliated with Nintendo, Niantic or Scopely.{' '}
        <a className="underline" href="https://github.com/frederickrico05/pokedex" target="_blank" rel="noreferrer">Source on GitHub</a>
      </footer>
    </div>
  )
}
