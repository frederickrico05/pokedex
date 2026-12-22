import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { art } from './lib/art'
import SwipeToast from './components/SwipeToast'
import { gameSearch, rate, slots, type TypeGoal } from './lib/goals'
import { attack, byId, byType, dataDate, forms, isMega, moveName, type Form } from './lib/go'
import { ownedTeam } from './lib/plan'
import { supabase } from './lib/supabase'
import { TYPES } from './lib/types'
import { TypeBadge } from './TypeBadge'

type Saved = Record<string, string[]> // type -> form ids
const GRADE: Record<string, string> = { S: 'bg-yellow-300 text-black', A: 'bg-green-400 text-black', B: 'bg-dex-lens text-black', C: 'bg-orange-400 text-black', D: 'bg-dex-text/15' }
const Grade = ({ g }: { g: string }) => <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm font-bold ${GRADE[g]}`}>{g}</span>
const small = 'rounded-lg bg-dex-dark px-3 py-1.5 text-xs font-bold disabled:opacity-40'

/**
 * Teams you edit. A type you haven't touched shows your roadmap's roster.
 * ponytail: kept in the account's user_metadata so it syncs with no table or SQL; it travels in the login token,
 * so move it to its own table if it grows beyond ids.
 */
export function useTeams(uid?: string) {
  const key = `teams:v1:${uid}`
  const client = useQueryClient()
  const [error, setError] = useState('')
  const saved = useQuery({
    queryKey: ['teams', uid], enabled: !!uid,
    queryFn: async (): Promise<Saved> =>
      (await supabase?.auth.getUser())?.data.user?.user_metadata.teams ?? JSON.parse(localStorage.getItem(key) ?? '{}'),
  })
  const setTeam = async (type: string, ids: string[]) => {
    const next = { ...client.getQueryData<Saved>(['teams', uid]), [type]: ids }
    client.setQueryData(['teams', uid], next)
    localStorage.setItem(key, JSON.stringify(next))
    const res = await supabase?.auth.updateUser({ data: { teams: next } })
    setError(res?.error ? "Couldn't save to your account. Check your connection and change the team again." : '')
  }
  return { saved: saved.data, setTeam, error }
}

type Props = { goal: TypeGoal; team: Form[]; owned: Set<number>; onChange: (ids: string[]) => void; children?: React.ReactNode }

function TeamCard({ goal, team, owned, onChange, children }: Props) {
  const { type } = goal
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState('')
  const ids = team.map((f) => f.id)
  const full = team.length >= 6
  const rating = rate(team, type)
  const weak = team[rating.weakest]
  const megas = team.filter(isMega).length
  const q = query.trim().toLowerCase()
  const score = (f: Form) => attack(f, [], type)?.score ?? 0
  // Typing searches every Pokémon; otherwise suggest the best ones for this type.
  const results = q
    ? forms.filter((f) => f.name.toLowerCase().includes(q)).sort((a, b) => score(b) - score(a)).slice(0, 9)
    : byType(type).slice(0, 9).map((a) => a.form)
  const fill = () => {
    const mine = ownedTeam(owned, [], type).map((a) => a.form.id).filter((id) => !ids.includes(id))
    onChange([...ids, ...mine].slice(0, 6))
  }
  const copy = async () => {
    const text = gameSearch(team)
    try { await navigator.clipboard.writeText(text); setCopied(`Copied: ${text}`) }
    catch { setCopied(`Copy this: ${text}`) }
  }

  return (
    <details className="mb-3 rounded-2xl bg-dex-panel p-4">
      <summary className="flex cursor-pointer items-center gap-3">
        <span className="w-16 shrink-0"><TypeBadge t={type} /></span>
        <span className="flex min-h-8 min-w-0 flex-1">
          {team.map((f, i) => <img key={i} src={art(f.dex)} alt={f.name} title={f.name} loading="lazy" className="h-8 w-8 min-w-0 object-contain" />)}
        </span>
        <span className={`text-sm font-bold ${full ? 'text-green-600' : ''}`}>{full ? '✓ Done' : `${team.length}/6`}</span>
        {team.length ? <Grade g={rating.grade} /> : <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center text-dex-text/30">–</span>}
      </summary>

      {full && (
        <p className="mt-3 rounded-lg bg-green-400/15 p-2 text-center text-sm font-bold text-green-600">
          🎉 Goal completed: {type[0].toUpperCase() + type.slice(1)} team is full
        </p>
      )}
      <div className="mt-3 rounded-lg bg-dex-dark p-3 text-xs">
        <p className="text-sm font-bold">Team rating: {rating.score}/100</p>
        {!full && <p className="text-dex-text/60">{6 - team.length} empty slot{team.length === 5 ? '' : 's'} count as zero.</p>}
        {full && weak && rating.parts[rating.weakest] < 90 && (
          <p className="text-dex-text/60">Weakest: {weak.name} ({rating.parts[rating.weakest]}%). Replacing it with {rating.best.name} raises the score most.</p>
        )}
        {megas > 1 && <p className="text-amber-600">Only one Mega can be active at a time.</p>}
      </div>

      <ul className="mt-3 grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }, (_, i) => {
          const f = team[i]
          return f ? (
            <li key={i} className="relative rounded-lg bg-dex-dark p-2 text-center text-xs">
              <button onClick={() => onChange(ids.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}
                className="absolute right-1 top-1 h-6 w-6 rounded-full bg-dex-text/10 hover:bg-dex-red">×</button>
              <img src={art(f.dex)} alt="" loading="lazy" className="mx-auto h-12 w-12 object-contain" />
              <div className="break-words font-bold">{f.name}</div>
              <div className="text-dex-text/50">{moveName(attack(f, [], type)?.charged ?? attack(f)?.charged ?? '')}</div>
              <div className="font-bold text-dex-lens">{rating.parts[i] ? `${rating.parts[i]}%` : `No ${type} moves`}</div>
            </li>
          ) : (
            <li key={i} className="grid min-h-24 place-items-center rounded-lg border-2 border-dashed border-dex-text/10 text-xs text-dex-text/30">Empty</li>
          )
        })}
      </ul>

      <div className="mt-2 flex flex-wrap gap-2">
        <button onClick={copy} disabled={!team.length} className={small}>Copy game search</button>
        <button onClick={fill} disabled={full} className={small}>Fill from my Pokémon</button>
        <button onClick={() => onChange([])} disabled={!team.length} className={small}>Clear</button>
      </div>
      {copied && <p role="status" className="mt-1 break-words text-xs text-dex-lens">{copied}. Paste it in Pokémon GO's search box.</p>}

      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a Pokémon to add…"
        aria-label={`Search a Pokémon to add to the ${type} team`}
        className="mt-3 w-full rounded-lg bg-dex-dark p-3 text-sm outline-none focus:ring-2 focus:ring-dex-lens" />
      <p className="my-2 text-xs text-dex-text/50">{full ? 'Team is full. Remove one to add another.' : q ? 'Tap to add' : `Best ${type} attackers, tap to add`}</p>
      <ul className="grid grid-cols-3 gap-2">
        {results.map((f) => (
          <li key={f.id}>
            <button disabled={full} onClick={() => { onChange([...ids, f.id]); setQuery('') }}
              className="h-full w-full rounded-lg bg-dex-dark p-2 text-center text-xs disabled:opacity-40">
              <img src={art(f.dex)} alt="" loading="lazy" className="mx-auto h-10 w-10 object-contain" />
              <span className="block break-words font-bold">{f.name}</span>
              {owned.has(f.dex) && <span className="text-green-600">✓ owned</span>}
            </button>
          </li>
        ))}
      </ul>
      {children}
    </details>
  )
}

type ListProps = {
  goals: TypeGoal[]; owned: Set<number>; teams: ReturnType<typeof useTeams>
  grind: (goal: TypeGoal) => React.ReactNode
}

export default function MyTeams({ goals, owned, teams, grind }: ListProps) {
  const all = TYPES.filter((t) => t !== 'normal')
    .map((type) => goals.find((g) => g.type === type) ?? { type, count: 0, roster: [], targets: [] })
    .sort((a, b) => b.count - a.count) // your built teams first
  const [done, setDone] = useState<{ id: number; type: string } | null>(null)
  const teamOf = (g: TypeGoal) => (teams.saved?.[g.type] ?? slots(g.roster)).flatMap((id) => byId.get(id) ?? [])

  const complete = all.filter((g) => teamOf(g).length === 6).length
  // Say so the moment an edit fills a team.
  const change = (g: TypeGoal, ids: string[]) => {
    if (ids.length === 6 && teamOf(g).length < 6) setDone({ id: Date.now(), type: g.type })
    teams.setTeam(g.type, ids)
  }

  return (
    <>
      {done && (
        <SwipeToast
          key={done.id} title="Goal completed!" icon={<span aria-hidden>🎉</span>}
          description={`Your ${done.type} raid team is full. ${complete} of ${all.length} types done.`}
          background="#1a1f36" color="#e8ecff" fuseColor="#4ade80" duration={5000} onClose={() => setDone(null)}
        />
      )}
      <p className={`mb-3 text-sm ${complete === all.length ? 'font-bold text-green-600' : 'text-dex-text/70'}`}>
        {complete === all.length ? '🏆 All raid goals completed!' : `${complete}/${all.length} goals completed. Tap a type to edit it.`}
      </p>
      <p className="mb-3 text-xs text-dex-text/40">
        Grades (S best, D weakest) compare each team with the six best normal attackers of that type, at level 40 with best moves.
        Your own CP and IVs aren't counted. Game data from {new Date(dataDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}.
      </p>
      {teams.error && <p role="status" className="mb-3 text-xs text-amber-600">{teams.error}</p>}
      {all.map((g) => (
        <TeamCard key={g.type} goal={g} team={teamOf(g)} owned={owned} onChange={(ids) => change(g, ids)}>
          {grind(g)}
        </TeamCard>
      ))}
    </>
  )
}
