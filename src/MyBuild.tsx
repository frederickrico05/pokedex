import { useEffect, useState } from 'react'
import { art } from './lib/art'
import { byId, forms, multiplier, type Form } from './lib/go'
import { getMatchups } from './lib/matchups'
import { TYPES } from './lib/types'
import { TypeBadge } from './TypeBadge'

const KEY = 'team:v1'
const byName = new Map(forms.map((f) => [f.name.toLowerCase(), f]))

/** Your own six, saved on this device, checked against the selected boss. */
export default function MyBuild({ boss }: { boss?: Form }) {
  const [ids, setIds] = useState<string[]>(() => JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  const [text, setText] = useState('')
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(ids)), [ids])
  const team = ids.flatMap((id) => byId.get(id) ?? [])

  const type = (value: string) => {
    const f = byName.get(value.toLowerCase())
    if (f && team.length < 6) { setIds([...ids, f.id]); setText('') }
    else setText(value)
  }
  // Attacking types that two or more members are weak to.
  const holes = TYPES.filter((t) => team.filter((f) => (getMatchups(f.types)[t] ?? 1) > 1).length >= 2)

  return (
    <section className="mb-4 rounded-2xl bg-dex-panel p-4">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-dex-lens">BUILD YOUR OWN TEAM ({team.length}/6)</h2>
      {team.length < 6 && (
        <input list="forms" value={text} onChange={(e) => type(e.target.value)} placeholder="Add a Pokémon…"
          aria-label="Add a Pokémon to your team"
          className="w-full rounded-lg bg-dex-dark px-3 py-2 outline-none focus:ring-2 focus:ring-dex-lens" />
      )}
      <datalist id="forms">{forms.map((f) => <option key={f.id} value={f.name} />)}</datalist>
      <ul className="mt-2 space-y-1">
        {team.map((f, i) => {
          const hit = boss ? multiplier(f.types, boss.types) : 1
          const taken = boss ? multiplier(boss.types, f.types) : 1
          return (
            <li key={i} className="flex items-center gap-2 rounded-lg bg-dex-dark p-2 text-xs">
              <img src={art(f.dex)} alt="" loading="lazy" className="h-10 w-10 object-contain" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{f.name}</div>
                {boss && (
                  <div className={hit > 1 ? 'text-green-600' : taken > 1 ? 'text-red-500' : 'text-dex-text/50'}>
                    hits {+hit.toFixed(2)}× · takes {+taken.toFixed(2)}×
                  </div>
                )}
              </div>
              <button onClick={() => setIds(ids.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}
                className="h-9 w-9 text-dex-text/60">✕</button>
            </li>
          )
        })}
      </ul>
      {!!holes.length && (
        <div className="mt-3 flex flex-wrap items-center gap-1 text-xs text-dex-text/60">
          Shared weaknesses: {holes.map((t) => <TypeBadge key={t} t={t} />)}
        </div>
      )}
    </section>
  )
}
