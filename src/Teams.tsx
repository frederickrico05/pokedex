import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import { GlideSelect } from './GlideSelect'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import type { Mon } from './lib/csv'
import { getFeed, type GameEvent } from './lib/feed'
import { bestRank, byType, findForm, moveName, multiplier, myTeam } from './lib/go'
import { raidGoals } from './lib/goals'
import { howToGet, ownedTeam, plan, type Boss, type Status } from './lib/plan'
import { raidBosses } from './lib/schedule'
import { supabase } from './lib/supabase'
import { TYPES } from './lib/types'
import { useCollection } from './lib/useCollection'
import MyBuild from './MyBuild'
import { Pick } from './Raids'
import { TypeBadge } from './TypeBadge'

const card = 'mb-4 rounded-2xl bg-dex-panel p-4'
const heading = 'mb-3 font-display text-[10px] leading-relaxed text-dex-lens'
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const name = (dex: number) => (pokemon[dex - 1]?.name ?? '?').replace(/^./, (c) => c.toUpperCase())
const BADGE: Record<Status, [string, string]> = {
  have: ['✓ Have', 'text-green-400'], upgrade: ['↑ Upgrade', 'text-yellow-300'], need: ['✗ Need', 'text-red-400'],
}
const TABS = [['goals', 'My goals'], ['plan', 'My plan'], ['grind', 'To grind'], ['tools', 'Tools']] as const

export default function Teams() {
  const uid = useSession()?.user.id
  const { data: flags } = useCollection(uid)
  const [now] = useState(() => Date.now())
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('goals')
  const [picked, setPicked] = useState('')
  const [type, setType] = useState('dragon')
  const events = useQuery({ queryKey: ['events'], queryFn: () => getFeed<GameEvent>('events'), staleTime: 15 * 60_000 })
  const mons = useQuery({
    queryKey: ['import', uid], enabled: !!uid && !!supabase,
    queryFn: async (): Promise<Mon[]> =>
      (await supabase!.from('imports').select('mons').eq('user_id', uid!).maybeSingle()).data?.mons ?? [],
  })

  // Your roadmap: the account copy, or the one kept on this device (same key as the Roadmap page).
  const roadmap = useQuery({
    queryKey: ['roadmap', uid], enabled: !!uid, staleTime: 0,
    queryFn: async (): Promise<string> =>
      (await supabase?.from('roadmaps').select('body').eq('user_id', uid!).maybeSingle())?.data?.body
        ?? localStorage.getItem(`roadmap:v1:${uid}`) ?? '',
  })
  // Least covered types first.
  const goals = raidGoals(roadmap.data ?? '').sort((a, b) => a.count - b.count)

  const bosses: Boss[] = raidBosses(events.data ?? [], now).flatMap((b) => {
    const form = findForm(b.name)
    return form ? [{ ...b, form }] : []
  })
  // What you own: catch ticks, your CSV upload and the rosters in your roadmap.
  const owned = new Set([
    ...Object.entries(flags).filter(([, f]) => f.caught).map(([id]) => +id),
    ...(mons.data ?? []).map((m) => m.dex),
    ...goals.flatMap((g) => g.roster.map((m) => m.form.dex)),
  ])
  const { entries, grind } = plan(bosses, owned)
  // Everything already live goes in one group (0), then one per start date.
  const group = (from: number) => (from <= now ? 0 : from)
  const dates = [...new Set(entries.map((e) => group(e.boss.from)))].sort((a, b) => a - b)
  const boss = bosses.find((b) => `${b.name}|${b.from}` === picked) ?? bosses[0]
  const worth = bosses.map((b) => ({ ...b, ...bestRank(b.form) })).filter((g) => g.rank > 0 && g.rank <= 15)
  const when = (from: number, to?: number) => (from <= now ? (to ? `now, until ${day(to)}` : 'now') : day(from))

  // With CP from an upload, rank your actual Pokémon; otherwise the species you've ticked.
  const yours = (types: string[]) => {
    const fromUpload = myTeam(mons.data ?? [], types)
    return fromUpload.length
      ? fromUpload.map((m, i) => <Pick key={i} dex={m.dex} sub={`CP ${m.cp} · ${multiplier(pokemon[m.dex - 1].types, types).toFixed(1)}×`} />)
      : ownedTeam(owned, types).map((a) => <Pick key={a.form.id} dex={a.form.dex} name={a.form.name} sub={moveName(a.charged)} />)
  }

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 border-b-4 border-dex-red pb-3 font-display text-sm">TEAMS & GOALS</h1>
      <div role="tablist" className="mb-4 inline-flex rounded-lg bg-dex-panel p-1">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className="relative rounded-md px-3 py-1.5 text-sm font-bold">
            {tab === id && <motion.span layoutId="teamtab" className="absolute inset-0 rounded-md bg-dex-red" />}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      {events.isError && <p className="mb-4 text-sm text-red-400">Couldn't load the raid schedule.</p>}
      {events.isPending && <p className="mb-4 text-sm text-white/60">Loading raids…</p>}
      {!owned.size && (tab === 'plan' || tab === 'grind') && (
        <p className="mb-4 rounded-xl bg-dex-panel p-3 text-sm text-white/70">
          I don't know what you own yet. Tick Pokémon in the <Link to="/" className="text-dex-lens">Pokédex</Link> or{' '}
          <Link to="/profile" className="text-dex-lens">upload your list</Link> and this fills in.
        </p>
      )}

      {tab === 'goals' && !roadmap.isPending && (goals.length ? (
        <>
          <p className="mb-3 text-sm text-white/70">{goals.filter((g) => g.count === 6).length}/{goals.length} types covered.</p>
          {goals.map((g) => {
            const listed = g.roster.reduce((n, m) => n + m.count, 0)
            const fillers = g.count < 6
              ? ownedTeam(owned, [], g.type).filter((a) => !g.roster.some((m) => m.form.dex === a.form.dex))
              : []
            return (
              <details key={g.type} className={card} open={g.count < 6}>
                <summary className="flex cursor-pointer items-center gap-3">
                  <TypeBadge t={g.type} />
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-dex-dark">
                    <span className={`block h-full ${g.count === 6 ? 'bg-green-400' : 'bg-dex-red'}`} style={{ width: `${(g.count / 6) * 100}%` }} />
                  </span>
                  <span className="text-sm font-bold">{g.count}/6</span>
                </summary>
                {!!g.roster.length && (
                  <>
                    <h3 className="mb-2 mt-3 text-sm font-bold">Your team</h3>
                    <ul className="grid grid-cols-3 gap-2">
                      {g.roster.map((m) => (
                        <Pick key={m.form.id} dex={m.form.dex} name={`${m.form.name}${m.count > 1 ? ` ×${m.count}` : ''}`} sub={m.note} />
                      ))}
                    </ul>
                  </>
                )}
                {g.count > listed && <p className="mt-2 text-xs text-white/50">{g.count - listed} more counted in your roadmap but not listed by name.</p>}
                {!!g.targets.length && (
                  <>
                    <h3 className="mb-2 mt-3 text-sm font-bold">{g.count < 6 ? `To grind (${6 - g.count} slots open)` : 'Upgrades'}</h3>
                    <ul className="space-y-2">
                      {g.targets.map((f) => {
                        const raid = bosses.find((b) => b.form.dex === f.dex)
                        const how = howToGet(f, raid, name)
                        return (
                          <li key={f.id} className="flex items-center gap-3 rounded-lg bg-dex-dark p-2">
                            <img src={art(f.dex)} alt="" loading="lazy" className="h-10 w-10 object-contain" />
                            <span className="min-w-0 flex-1 text-xs">
                              <span className="block text-sm font-bold">{f.name}</span>
                              <span className="block text-dex-lens">{how === 'raid' ? `In raids ${when(raid!.from, raid!.to)}` : how}</span>
                            </span>
                            {owned.has(f.dex) && <span className="shrink-0 text-xs text-green-400">✓ species owned</span>}
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
                {!!fillers.length && (
                  <>
                    <h3 className="mb-2 mt-3 text-sm font-bold">Also in your Pokédex</h3>
                    <ul className="grid grid-cols-3 gap-2">
                      {fillers.map((a) => <Pick key={a.form.id} dex={a.form.dex} name={a.form.name} sub={moveName(a.charged)} />)}
                    </ul>
                  </>
                )}
              </details>
            )
          })}
        </>
      ) : (
        <p className="mb-4 rounded-xl bg-dex-panel p-3 text-sm text-white/70">
          No raid goals yet. <Link to="/roadmap" className="text-dex-lens">Paste your roadmap</Link> with a “Type | Status | Main targets” table and your teams show up here.
        </p>
      ))}

      {tab === 'plan' && dates.map((from) => {
        const list = entries.filter((e) => group(e.boss.from) === from)
        return (
          <section key={from} className={card}>
            <h2 className={heading}>{from ? day(from).toUpperCase() : 'RAIDING NOW'}</h2>
            {list.map(({ boss: b, picks }) => {
              const team = yours(b.form.types)
              return (
                <details key={b.name} className="border-t border-white/10 py-2 first-of-type:border-0" open={!from}>
                  <summary className="flex cursor-pointer items-center gap-3">
                    <img src={b.image} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{b.name}</span>
                      <span className="block text-xs text-white/60">
                        {from ? `${day(b.from)} – ${day(b.to)}` : `until ${day(b.to)}`} ·{' '}
                        {picks.filter((p) => p.status === 'have').length}/6 ready
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1">{b.form.types.map((t) => <TypeBadge key={t} t={t} />)}</span>
                  </summary>
                  <h3 className="mb-2 mt-3 text-sm font-bold">Your team</h3>
                  {team.length
                    ? <ul className="grid grid-cols-3 gap-2">{team}</ul>
                    : <p className="text-xs text-white/60">Nothing you own hits this boss hard yet.</p>}
                  <h3 className="mb-2 mt-3 text-sm font-bold">Best team, and what's pending</h3>
                  <ul className="grid grid-cols-3 gap-2">
                    {picks.map((p) => (
                      <li key={p.form.id} className="rounded-lg bg-dex-dark p-2 text-center text-xs">
                        <img src={art(p.form.dex)} alt="" loading="lazy" className="mx-auto h-12 w-12 object-contain" />
                        <div className="break-words font-bold">{p.form.name}</div>
                        <div className={BADGE[p.status][1]}>{BADGE[p.status][0]}</div>
                        <div className="text-white/50">{moveName(p.charged)}</div>
                      </li>
                    ))}
                  </ul>
                </details>
              )
            })}
          </section>
        )
      })}

      {tab === 'grind' && !!events.data && (
        <>
          <section className={card}>
            <h2 className={heading}>GRIND THESE FIRST</h2>
            <ol className="space-y-2">
              {grind.slice(0, 12).map((g, i) => {
                const raid = bosses.find((b) => b.form.dex === g.form.dex)
                const how = howToGet(g.form, raid, name)
                return (
                  <li key={g.form.id} className="flex items-center gap-3 rounded-lg bg-dex-dark p-2">
                    <span className="w-5 shrink-0 text-center font-display text-[10px] text-white/50">{i + 1}</span>
                    <img src={art(g.form.dex)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="text-sm font-bold">{g.form.name}</div>
                      <div className="text-dex-lens">{how === 'raid' ? `In raids ${when(raid!.from, raid!.to)}` : how}</div>
                      <div className="text-white/60">
                        Helps vs {g.bosses.slice(0, 3).join(', ')}{g.bosses.length > 3 ? ` +${g.bosses.length - 3}` : ''} · first needed {when(g.first)}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
            {!grind.length && <p className="text-sm text-white/60">You have everything recommended for the announced raids.</p>}
          </section>

          <section className={card}>
            <h2 className={heading}>RAIDS WORTH DOING</h2>
            <ul className="space-y-2">
              {worth.map((g) => (
                <li key={`${g.name}|${g.from}`} className="flex items-center gap-3 rounded-lg bg-dex-dark p-2">
                  <img src={g.image} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{g.name} {owned.has(g.form.dex) && <span className="text-xs text-green-400">✓</span>}</div>
                    <div className="text-xs text-white/60">#{g.rank} <span className="capitalize">{g.type}</span> attacker</div>
                  </div>
                  <span className="shrink-0 text-xs text-dex-lens">{when(g.from, g.to)}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {tab === 'tools' && (
        <>
          {boss && (
            <section className={card}>
              <h2 className={heading}>CHECK A BOSS</h2>
              <GlideSelect label="Raid boss" value={`${boss.name}|${boss.from}`} onChange={setPicked} className="rounded-lg bg-dex-dark"
                options={bosses.map((b) => ({ value: `${b.name}|${b.from}`, label: `${b.name} · ${when(b.from)}` }))} />
            </section>
          )}
          <MyBuild boss={boss?.form} />
          <section className={card}>
            <h2 className={heading}>BEST ATTACKERS BY TYPE</h2>
            <GlideSelect label="Attacker type" value={type} onChange={setType} className="mb-3 rounded-lg bg-dex-dark"
              options={TYPES.map((t) => ({ value: t, label: t }))} />
            <ul className="grid grid-cols-3 gap-2">
              {byType(type).slice(0, 9).map((a, i) => <Pick key={a.form.id} dex={a.form.dex} name={a.form.name} sub={`#${i + 1} · ${moveName(a.charged)}`} />)}
            </ul>
          </section>
        </>
      )}

      <p className="text-center text-[11px] text-white/40">
        Estimates from Pokémon GO stats and moves. They ignore dodging and weather.
        Raid data: <a className="underline" href="https://leekduck.com" target="_blank" rel="noreferrer">LeekDuck.com</a> via ScrapedDuck.
      </p>
    </div>
  )
}
