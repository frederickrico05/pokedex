import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import type { Mon } from './lib/csv'
import { edge, myTeam, topCounters } from './lib/counters'
import { getFeed, type GameEvent, type Raid } from './lib/feed'
import { getMatchups } from './lib/matchups'
import { supabase } from './lib/supabase'
import { Splash } from './Pokeball'
import { TypeBadge } from './TypeBadge'

const Pick = ({ dex, sub }: { dex: number; sub: string }) => (
  <li className="rounded-lg bg-dex-dark p-2 text-center text-xs">
    <img src={art(dex)} alt="" loading="lazy" className="mx-auto h-12 w-12 object-contain" />
    <div className="truncate font-bold capitalize">{pokemon[dex - 1].name}</div>
    <div className="text-white/50">{sub}</div>
  </li>
)

function RaidCard({ raid, mons }: { raid: Raid; mons: Mon[] }) {
  const [open, setOpen] = useState(false)
  const types = raid.types.map((t) => t.name)
  const weak = Object.entries(getMatchups(types)).filter(([, m]) => m > 1).sort((a, b) => b[1] - a[1])
  const mine = open ? myTeam(mons, types) : []
  const { normal, boosted } = raid.combatPower

  return (
    <motion.li layout className="rounded-2xl bg-dex-panel p-4">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 text-left">
        <img src={raid.image} alt="" loading="lazy" className="h-16 w-16 object-contain" />
        <div className="min-w-0 flex-1">
          <div className="font-bold">{raid.name} {raid.canBeShiny && <span title="Can be shiny">✨</span>}</div>
          <div className="mt-1 flex flex-wrap gap-1">{types.map((t) => <TypeBadge key={t} t={t} />)}</div>
          <div className="mt-1 text-xs text-white/60">
            CP {normal.min}–{normal.max} · boosted {boosted.min}–{boosted.max} ({raid.boostedWeather.map((w) => w.name).join(', ')})
          </div>
        </div>
        <span aria-hidden className="text-dex-lens">{open ? '▲' : '▼'}</span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-white/60">
        Weak to {weak.map(([t]) => <TypeBadge key={t} t={t} />)}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <h3 className="mb-2 mt-3 text-sm font-bold">Your team</h3>
            {mine.length ? (
              <ul className="grid grid-cols-3 gap-2">
                {mine.map((m, i) => <Pick key={i} dex={m.dex} sub={`CP ${m.cp} · ${edge(pokemon[m.dex - 1].types, types).toFixed(1)}×`} />)}
              </ul>
            ) : (
              <p className="text-xs text-white/60">
                {mons.length ? 'None of your imported Pokémon hit this boss hard.' : <>
                  <Link to="/profile" className="text-dex-lens">Import your Pokémon</Link> to get a team from your own.</>}
              </p>
            )}
            <h3 className="mb-2 mt-3 text-sm font-bold">Top counters</h3>
            <ul className="grid grid-cols-3 gap-2">
              {topCounters(types).map((p) => <Pick key={p.id} dex={p.id} sub={`${edge(p.types, types).toFixed(1)}×`} />)}
            </ul>
            <p className="mt-2 text-[11px] text-white/40">Estimate from type and stats. It ignores moves.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

// The boss list can trail a rotation change; the event schedule is dated, so show it alongside.
function LiveRotation({ events }: { events: GameEvent[] }) {
  const [now] = useState(() => Date.now())
  const live = events.filter((e) =>
    e.eventType === 'raid-battles' && e.start && e.end && +new Date(e.start) <= now && +new Date(e.end) > now)
  if (!live.length) return null
  return (
    <aside className="mb-4 rounded-2xl border-2 border-dex-lens/40 p-3 text-sm">
      <h2 className="mb-1 font-display text-[10px] text-dex-lens">LIVE ROTATION</h2>
      <ul>{live.map((e) => <li key={e.eventID}>{e.name}</li>)}</ul>
      <p className="mt-1 text-xs text-white/50">The boss list below can lag for a while after a rotation changes.</p>
    </aside>
  )
}

const left = (ms: number) => {
  const h = Math.floor(ms / 3_600_000)
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h` : `${Math.ceil(ms / 60_000)}m`
}

function Events({ events }: { events: GameEvent[] }) {
  const [now] = useState(() => Date.now())
  // Times without "Z" are the player's local time, which is how Date parses them.
  const timed = events.flatMap((e) =>
    e.start && e.end && +new Date(e.end) > now ? [{ ...e, from: +new Date(e.start), to: +new Date(e.end) }] : [])
  const groups = [
    ['Happening now', timed.filter((e) => e.from <= now).sort((a, b) => a.to - b.to)],
    ['Coming up', timed.filter((e) => e.from > now).sort((a, b) => a.from - b.from)],
  ] as const
  return groups.map(([title, list]) => (
    <section key={title} className="mb-5">
      <h2 className="mb-2 font-display text-[10px] text-dex-lens">{title.toUpperCase()}</h2>
      {!list.length && <p className="text-sm text-white/60">Nothing listed.</p>}
      <ul className="space-y-2">
        {list.map((e) => (
          <li key={e.eventID}>
            <a href={e.link.startsWith('https://leekduck.com/') ? e.link : 'https://leekduck.com/events/'}
              target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl bg-dex-panel p-3">
              <img src={e.image} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">{e.name}</div>
                <div className="text-xs text-white/50">{e.heading}</div>
              </div>
              <span className="shrink-0 text-xs text-dex-lens">
                {e.from <= now ? `ends in ${left(e.to - now)}` : `in ${left(e.from - now)}`}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  ))
}

export default function Raids() {
  const uid = useSession()?.user.id
  const [tab, setTab] = useState<'raids' | 'events'>('raids')
  const raids = useQuery({ queryKey: ['raids'], queryFn: () => getFeed<Raid>('raids'), staleTime: 15 * 60_000 })
  const events = useQuery({ queryKey: ['events'], queryFn: () => getFeed<GameEvent>('events'), staleTime: 15 * 60_000 })
  const mons = useQuery({
    queryKey: ['import', uid], enabled: !!uid && !!supabase,
    queryFn: async () => (await supabase!.from('imports').select('mons').eq('user_id', uid!).maybeSingle()).data?.mons ?? [],
  })
  const q = tab === 'raids' ? raids : events
  const tiers = [...new Set(raids.data?.map((r) => r.tier))]

  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-4 flex items-center gap-3 border-b-4 border-dex-red pb-3">
        <Link to="/" className="text-dex-lens">← Dex</Link>
        <h1 className="font-display text-sm">RAIDS & EVENTS</h1>
      </header>
      <div role="tablist" className="mb-4 inline-flex rounded-lg bg-dex-panel p-1">
        {(['raids', 'events'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className="relative rounded-md px-4 py-1.5 text-sm font-bold capitalize">
            {tab === t && <motion.span layoutId="raidtab" className="absolute inset-0 rounded-md bg-dex-red" />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      {q.isPending && <Splash />}
      {q.isError && (
        <p className="text-sm text-red-400">
          Couldn't load the feed. <button onClick={() => q.refetch()} className="text-dex-lens">Try again</button>
        </p>
      )}
      {tab === 'raids' && events.data && <LiveRotation events={events.data} />}
      {tab === 'raids' && tiers.map((tier) => (
        <section key={tier} className="mb-5">
          <h2 className="mb-2 font-display text-[10px] text-dex-lens">{tier.toUpperCase()}</h2>
          <ul className="space-y-2">
            {raids.data!.filter((r) => r.tier === tier).map((r) => <RaidCard key={r.name} raid={r} mons={mons.data ?? []} />)}
          </ul>
        </section>
      ))}
      {tab === 'events' && events.data && <Events events={events.data} />}

      <p className="mt-6 text-center text-xs text-white/40">
        Data: <a className="underline" href="https://leekduck.com" target="_blank" rel="noreferrer">LeekDuck.com</a> via{' '}
        <a className="underline" href="https://github.com/bigfoott/ScrapedDuck" target="_blank" rel="noreferrer">ScrapedDuck</a>.
      </p>
    </div>
  )
}
