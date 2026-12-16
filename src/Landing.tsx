import { useEffect } from 'react'
import { motion } from 'motion/react'
import { Link, useLocation } from 'react-router-dom'
import detail from '../docs/detail.png'
import pokedex from '../docs/pokedex.png'
import pvp from '../docs/pvp.png'
import raids from '../docs/raids.png'
import teams from '../docs/teams.png'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import { Pokeball } from './Pokeball'

// Always the newest release, so this link never needs updating.
export const APK = 'https://github.com/frederickrico05/pokedex/releases/latest/download/pokedex-go.apk'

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

const MENU = [['features', 'Features'], ['screens', 'Screenshots'], ['download', 'Download']]
const primary = 'rounded-xl bg-dex-red px-6 py-3 text-center font-bold shadow-lg'
const secondary = 'rounded-xl border-2 border-dex-lens/50 px-6 py-3 text-center font-bold text-dex-lens'
const heading = 'mb-6 text-center font-display text-sm leading-relaxed'
const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } }

export default function Landing() {
  const { pathname } = useLocation()
  const session = useSession()
  useEffect(() => {
    if (pathname === '/download') document.getElementById('download')?.scrollIntoView()
  }, [pathname])

  return (
    <div id="top" className="overflow-x-clip">
      <header className="sticky top-0 z-10 border-b-4 border-dex-red bg-dex-dark/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4">
          <a href="#top" className="flex h-14 items-center gap-3">
            <Pokeball size={32} />
            <span className="font-display text-xs">POKÉDEX GO</span>
          </a>
          {/* Its own row on phones, beside the logo on wider screens. */}
          <nav aria-label="Main" className="order-last flex w-full justify-between border-t border-white/10 text-sm font-bold sm:order-none sm:w-auto sm:justify-start sm:gap-6 sm:border-0">
            {MENU.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="py-3 text-white/70 hover:text-white">{label}</a>
            ))}
          </nav>
          <Link to={session ? '/' : '/login'} className="ml-auto rounded-lg bg-dex-red px-3 py-2 text-sm font-bold">
            {session ? 'Open Pokédex' : 'Log in'}
          </Link>
        </div>
      </header>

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
          <p className="mx-auto mt-4 max-w-md text-white/70">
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
                <p className="mt-1 text-sm text-white/60">{text}</p>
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
                <p className="mt-2 text-center text-xs text-white/60">{label}</p>
              </li>
            ))}
          </ul>
        </section>

        <motion.section {...reveal} id="download" className="my-8 scroll-mt-28 rounded-3xl border-4 border-dex-red bg-dex-panel p-6 text-center">
          <h2 className={heading}>DOWNLOAD FOR ANDROID</h2>
          <a href={APK} className={`${primary} inline-block`}>⬇ Download APK</a>
          <p className="mt-2 text-xs text-white/50">About 5 MB · free · Android 7 or newer</p>
          <ol className="mx-auto mt-5 max-w-sm list-decimal space-y-1 pl-5 text-left text-sm text-white/70">
            {STEPS.map((s) => <li key={s}>{s}</li>)}
          </ol>
          <p className="mt-4 text-sm text-white/60">
            On iPhone or a computer, <Link to="/login" className="text-dex-lens">use the website</Link>.
          </p>
        </motion.section>
      </main>

      <footer className="p-6 text-center text-xs text-white/40">
        A free fan project, not affiliated with Nintendo, Niantic or Scopely.{' '}
        <a className="underline" href="https://github.com/frederickrico05/pokedex" target="_blank" rel="noreferrer">Source on GitHub</a>
      </footer>
    </div>
  )
}
