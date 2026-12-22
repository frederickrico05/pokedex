import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import { GlideSelect } from './GlideSelect'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import type { Mon } from './lib/csv'
import { getFeed, type GameEvent } from './lib/feed'
import { bestRank, byId, byType, findForm, moveName, multiplier, myTeam } from './lib/go'
import { raidGoals } from './lib/goals'
import { howToGet, ownedTeam, plan, type Boss, type Status } from './lib/plan'
import { raidBosses } from './lib/schedule'
import { supabase } from './lib/supabase'
import { TYPES } from './lib/types'
import { useCollection } from './lib/useCollection'
import { PageHeader, Tabs } from './components/ui'
import BattleTeams from './BattleTeams'
import { useT } from './lib/i18n'
import MyBuild from './MyBuild'
import Roadmap from './Roadmap'
import MyTeams, { useTeams } from './MyTeams'
import { Pick } from './Raids'
import { TypeBadge } from './TypeBadge'

const card = 'mb-4 rounded-2xl bg-dex-panel p-4'
const heading = 'mb-3 text-xs font-bold uppercase tracking-wider text-dex-lens'
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const name = (dex: number) => (pokemon[dex - 1]?.name ?? '?').replace(/^./, (c) => c.toUpperCase())
const BADGE: Record<Status, [string, string]> = {
  have: ['✓ Have', 'text-green-600'], upgrade: ['↑ Upgrade', 'text-amber-600'], need: ['✗ Need', 'text-red-500'],
}
type Tab = 'raid' | 'battle' | 'tools' | 'roadmap' | 'plan' | 'grind'

export default function Teams({ mode }: { mode: 'teams' | 'goals' }) {
  const t = useT()
  const uid = useSession()?.user.id
  const { data: flags } = useCollection(uid)
  const [now] = useState(() => Date.now())
  const [tab, setTab] = useState<Tab>(mode === 'teams' ? 'raid' : 'roadmap')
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
  const goals = raidGoals(roadmap.data ?? '')
  const teams = useTeams(uid)

  const bosses: Boss[] = raidBosses(events.data ?? [], now).flatMap((b) => {
    const form = findForm(b.name)
    return form ? [{ ...b, form }] : []
  })
  // What you own: catch ticks, your CSV upload and the rosters in your roadmap.
  const owned = new Set([
    ...Object.entries(flags).filter(([, f]) => f.caught).map(([id]) => +id),
    ...(mons.data ?? []).map((m) => m.dex),
    ...goals.flatMap((g) => g.roster.map((m) => m.form.dex)),
    ...Object.values(teams.saved ?? {}).flat().flatMap((id) => byId.get(id)?.dex ?? []),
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
      <PageHeader title={t(mode === 'teams' ? 'teams.title' : 'goals.title')} sub={t(mode === 'teams' ? 'teams.sub' : 'goals.sub')} />
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={mode === 'teams'
        ? [['raid', t('teams.raid')], ['battle', t('teams.battle')], ['tools', t('teams.tools')]] as const
        : [['roadmap', t('goals.roadmap')], ['plan', t('goals.plan')], ['grind', t('goals.grind')]] as const} />

      {events.isError && <p className="mb-4 text-sm text-red-500">Couldn't load the raid schedule.</p>}
      {events.isPending && <p className="mb-4 text-sm text-dex-text/60">Loading raids…</p>}
      {!owned.size && (tab === 'plan' || tab === 'grind') && (
        <p className="mb-4 rounded-xl bg-dex-panel p-3 text-sm text-dex-text/70">
          I don't know what you own yet. Tick Pokémon in the <Link to="/" className="text-dex-lens">Pokédex</Link> or{' '}
          <Link to="/profile" className="text-dex-lens">upload your list</Link> and this fills in.
        </p>
      )}

      {tab === 'battle' && !roadmap.isPending && <BattleTeams teams={teams} roadmap={roadmap.data ?? ''} />}

      {tab === 'roadmap' && <Roadmap embedded />}

      {tab === 'raid' && !roadmap.isPending && (
        <>
          {!goals.length && (
            <p className="mb-3 rounded-xl bg-dex-panel p-3 text-sm text-dex-text/70">
              Build teams below, or <Link to="/roadmap" className="text-dex-lens">add your goals</Link> to fill them in.
            </p>
          )}
          <MyTeams goals={goals} owned={owned} teams={teams} grind={(g) => (
            <>
                {!!g.targets.length && (
                  <>
                    <h3 className="mb-2 mt-3 text-sm font-bold">{g.count < 6 ? 'To grind' : 'Upgrades'}</h3>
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
                            {owned.has(f.dex) && <span className="shrink-0 text-xs text-green-600">✓ species owned</span>}
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
            </>
          )} />
        </>
      )}

      {tab === 'plan' && dates.map((from) => {
        const list = entries.filter((e) => group(e.boss.from) === from)
        return (
          <section key={from} className={card}>
            <h2 className={heading}>{from ? day(from).toUpperCase() : 'RAIDING NOW'}</h2>
            {list.map(({ boss: b, picks }) => {
              const team = yours(b.form.types)
              return (
                <details key={b.name} className="border-t border-dex-text/10 py-2 first-of-type:border-0" open={!from}>
                  <summary className="flex cursor-pointer items-center gap-3">
                    <img src={b.image} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{b.name}</span>
                      <span className="block text-xs text-dex-text/60">
                        {from ? `${day(b.from)} – ${day(b.to)}` : `until ${day(b.to)}`} ·{' '}
                        {picks.filter((p) => p.status === 'have').length}/6 ready
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1">{b.form.types.map((t) => <TypeBadge key={t} t={t} />)}</span>
                  </summary>
                  <h3 className="mb-2 mt-3 text-sm font-bold">Your team</h3>
                  {team.length
                    ? <ul className="grid grid-cols-3 gap-2">{team}</ul>
                    : <p className="text-xs text-dex-text/60">Nothing you own hits this boss hard yet.</p>}
                  <h3 className="mb-2 mt-3 text-sm font-bold">Best team, and what's pending</h3>
                  <ul className="grid grid-cols-3 gap-2">
                    {picks.map((p) => (
                      <li key={p.form.id} className="rounded-lg bg-dex-dark p-2 text-center text-xs">
                        <img src={art(p.form.dex)} alt="" loading="lazy" className="mx-auto h-12 w-12 object-contain" />
                        <div className="break-words font-bold">{p.form.name}</div>
                        <div className={BADGE[p.status][1]}>{BADGE[p.status][0]}</div>
                        <div className="text-dex-text/50">{moveName(p.charged)}</div>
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
                    <span className="w-5 shrink-0 text-center text-xs font-semibold text-dex-text/50">{i + 1}</span>
                    <img src={art(g.form.dex)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="text-sm font-bold">{g.form.name}</div>
                      <div className="text-dex-lens">{how === 'raid' ? `In raids ${when(raid!.from, raid!.to)}` : how}</div>
                      <div className="text-dex-text/60">
                        Helps vs {g.bosses.slice(0, 3).join(', ')}{g.bosses.length > 3 ? ` +${g.bosses.length - 3}` : ''} · first needed {when(g.first)}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
            {!grind.length && <p className="text-sm text-dex-text/60">You have everything recommended for the announced raids.</p>}
          </section>

          <section className={card}>
            <h2 className={heading}>RAIDS WORTH DOING</h2>
            <ul className="space-y-2">
              {worth.map((g) => (
                <li key={`${g.name}|${g.from}`} className="flex items-center gap-3 rounded-lg bg-dex-dark p-2">
                  <img src={g.image} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{g.name} {owned.has(g.form.dex) && <span className="text-xs text-green-600">✓</span>}</div>
                    <div className="text-xs text-dex-text/60">#{g.rank} <span className="capitalize">{g.type}</span> attacker</div>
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

      <p className="text-center text-[11px] text-dex-text/40">
        Estimates from Pokémon GO stats and moves. They ignore dodging and weather.
        Raid data: <a className="underline" href="https://leekduck.com" target="_blank" rel="noreferrer">LeekDuck.com</a> via ScrapedDuck.
      </p>
    </div>
  )
}
