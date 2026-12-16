import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import { GlideSelect } from './GlideSelect'
import { useSession } from './lib/auth'
import { bestRank, byType, findForm, moveName, multiplier, myTeam, topCounters } from './lib/go'
import type { Mon } from './lib/csv'
import { getFeed, type GameEvent } from './lib/feed'
import { raidBosses } from './lib/schedule'
import { supabase } from './lib/supabase'
import { TYPES } from './lib/types'
import MyBuild from './MyBuild'
import { Pick } from './Raids'
import { TypeBadge } from './TypeBadge'

const card = 'mb-4 rounded-2xl bg-dex-panel p-4'
const heading = 'mb-3 font-display text-[10px] text-dex-lens'
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export default function Teams() {
  const uid = useSession()?.user.id
  const [now] = useState(() => Date.now())
  const [picked, setPicked] = useState('')
  const [type, setType] = useState('dragon')
  const events = useQuery({ queryKey: ['events'], queryFn: () => getFeed<GameEvent>('events'), staleTime: 15 * 60_000 })
  const mons = useQuery({
    queryKey: ['import', uid], enabled: !!uid && !!supabase,
    queryFn: async (): Promise<Mon[]> =>
      (await supabase!.from('imports').select('mons').eq('user_id', uid!).maybeSingle()).data?.mons ?? [],
  })

  const bosses = raidBosses(events.data ?? [], now).flatMap((b) => {
    const p = findForm(b.name)
    return p ? [{ ...b, p, key: `${b.name}|${b.from}` }] : []
  })
  const boss = bosses.find((b) => b.key === picked) ?? bosses[0]
  const mine = boss ? myTeam(mons.data ?? [], boss.p.types) : []
  // Worth raiding for: ranks in the top 15 attackers of one of its types.
  const goals = bosses
    .map((b) => ({ ...b, ...bestRank(b.p) }))
    .filter((g) => g.rank > 0 && g.rank <= 15)
    .sort((a, b) => a.from - b.from || a.rank - b.rank)

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 border-b-4 border-dex-red pb-3 font-display text-sm">TEAMS & GOALS</h1>

      {events.isError && <p className="mb-4 text-sm text-red-400">Couldn't load the raid schedule.</p>}
      {events.isPending && <p className="mb-4 text-sm text-white/60">Loading raids…</p>}

      {boss && (
        <section className={card}>
          <h2 className={heading}>RAID TEAM BUILDER</h2>
          <GlideSelect label="Raid boss" value={boss.key} onChange={setPicked} className="rounded-lg bg-dex-dark"
            options={bosses.map((b) => ({ value: b.key, label: `${b.name} · ${b.from <= now ? 'now' : day(b.from)}` }))} />
          <div className="mt-3 flex items-center gap-3">
            <img src={boss.image} alt="" className="h-16 w-16 object-contain" />
            <div className="flex flex-wrap gap-1">{boss.p.types.map((t) => <TypeBadge key={t} t={t} />)}</div>
          </div>
          <h3 className="mb-2 mt-3 text-sm font-bold">Recommended team</h3>
          <ul className="grid grid-cols-3 gap-2">
            {topCounters(boss.p.types).map((a) => <Pick key={a.form.id} dex={a.form.dex} name={a.form.name} sub={`${moveName(a.fast)} · ${moveName(a.charged)}`} />)}
          </ul>
          <h3 className="mb-2 mt-3 text-sm font-bold">From your Pokémon</h3>
          {mine.length ? (
            <ul className="grid grid-cols-3 gap-2">
              {mine.map((m, i) => <Pick key={i} dex={m.dex} sub={`CP ${m.cp} · ${multiplier(pokemon[m.dex - 1].types, boss.p.types).toFixed(1)}×`} />)}
            </ul>
          ) : (
            <p className="text-xs text-white/60">
              {mons.data?.length ? 'None of your imported Pokémon hit this boss hard.' : <>
                <Link to="/profile" className="text-dex-lens">Upload your Pokémon</Link> to see this.</>}
            </p>
          )}
        </section>
      )}

      <MyBuild boss={boss?.p} />

      {!!events.data && (
        <section className={card}>
          <h2 className={heading}>GOALS: WORTH RAIDING FOR</h2>
          {!goals.length && <p className="text-sm text-white/60">No standout attackers in the announced raids.</p>}
          <ul className="space-y-2">
            {goals.map((g) => (
              <li key={g.key} className="flex items-center gap-3 rounded-lg bg-dex-dark p-2">
                <img src={g.image} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{g.name}</div>
                  <div className="text-xs text-white/60">#{g.rank} <span className="capitalize">{g.type}</span> attacker</div>
                </div>
                <span className="shrink-0 text-xs text-dex-lens">{g.from <= now ? `now, until ${day(g.to)}` : `${day(g.from)} – ${day(g.to)}`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <h2 className={heading}>BEST ATTACKERS BY TYPE</h2>
        <GlideSelect label="Attacker type" value={type} onChange={setType} className="mb-3 rounded-lg bg-dex-dark"
          options={TYPES.map((t) => ({ value: t, label: t }))} />
        <ul className="grid grid-cols-3 gap-2">
          {byType(type).slice(0, 9).map((a, i) => <Pick key={a.form.id} dex={a.form.dex} name={a.form.name} sub={`#${i + 1} · ${moveName(a.charged)}`} />)}
        </ul>
      </section>

      <p className="text-center text-[11px] text-white/40">
        Estimates from Pokémon GO stats and moves. They ignore dodging and weather. Game data: PvPoke and PokeMiners.
        Raid data: <a className="underline" href="https://leekduck.com" target="_blank" rel="noreferrer">LeekDuck.com</a> via ScrapedDuck.
      </p>
    </div>
  )
}
