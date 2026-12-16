import { useState } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { getMatchups, group, multiplier } from './lib/matchups'
import { TYPES, TYPE_COLOR } from './lib/types'
import { TypeBadge } from './TypeBadge'

type Mode = 'attack' | 'defend'

const cellStyle = (m: number) =>
  m > 1 ? 'bg-green-500/80 text-black' : m < 0.5 ? 'bg-red-900/80' : m < 1 ? 'bg-orange-500/70 text-black' : ''

export default function Types() {
  const [mode, setMode] = useState<Mode>('defend')
  const [sel, setSel] = useState<string[]>(['water'])

  const pick = (t: string) =>
    setSel((s) =>
      mode === 'attack' ? [t] : s.includes(t) ? (s.length > 1 ? s.filter((x) => x !== t) : s) : [...s.slice(-1), t],
    )
  const switchMode = (m: Mode) => {
    setMode(m)
    setSel((s) => [s[s.length - 1]])
  }

  // Attacking: what the picked type does to every defender. Defending: what hits the picked type(s).
  const groups = group(
    mode === 'attack'
      ? Object.fromEntries(TYPES.map((d) => [d, multiplier(sel[0], d)]))
      : getMatchups(sel),
  )

  return (
    <div className="mx-auto max-w-6xl p-4">
      <header className="mb-4 flex items-center gap-3 border-b-4 border-dex-red pb-3">
        <Link to="/" className="text-dex-lens">← Dex</Link>
        <h1 className="font-display text-sm">TYPE CHART</h1>
      </header>

      <div role="tablist" className="mb-3 inline-flex rounded-lg bg-dex-panel p-1">
        {(['defend', 'attack'] as const).map((m) => (
          <button
            key={m} role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
            className="relative rounded-md px-4 py-1.5 text-sm font-bold"
          >
            {mode === m && (
              <motion.span layoutId="mode" className="absolute inset-0 rounded-md bg-dex-red" />
            )}
            <span className="relative">{m === 'defend' ? 'Defending' : 'Attacking'}</span>
          </button>
        ))}
      </div>
      <p className="mb-3 text-sm text-white/60">
        {mode === 'defend'
          ? 'Pick up to 2 types (a dual-type Pokémon) to see what hits it.'
          : 'Pick an attacking type to see what it hits.'}
      </p>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t} onClick={() => pick(t)} aria-pressed={sel.includes(t)}
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase text-black transition ${sel.includes(t) ? 'ring-4 ring-white' : 'opacity-60'}`}
            style={{ background: TYPE_COLOR[t] }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-2 rounded-2xl bg-dex-panel p-4">
        {groups.map(([m, types]) => (
          <motion.div key={`${mode}-${sel}-${m}`} layout className="flex items-center gap-2"
            initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
            <span className={`w-16 shrink-0 text-sm font-bold ${(m > 1) === (mode === 'attack') ? 'text-green-400' : 'text-red-400'}`}>
              {m}×
            </span>
            <div className="flex flex-wrap gap-1">{types.map((t) => <TypeBadge key={t} t={t} />)}</div>
          </motion.div>
        ))}
        {!groups.length && <p className="text-sm text-white/60">All neutral.</p>}
      </div>
      <p className="mt-2 text-xs text-white/50">
        {mode === 'defend' ? 'Red = hits it harder, green = it resists. ' : 'Green = super effective, red = resisted. '}
        Chart cells: green = super effective, orange = resisted, dark red = immune. Pokémon GO values: 1.6× / 0.625× / 0.39×; dual types multiply.
      </p>

      <h2 className="mb-2 mt-6 font-display text-[10px] text-dex-lens">FULL CHART (attacker ↓, defender →)</h2>
      <div className="overflow-x-auto rounded-xl bg-dex-panel p-2">
        <table className="border-separate border-spacing-0.5 text-center text-[10px]">
          <thead>
            <tr>
              <th />
              {TYPES.map((d) => (
                <th key={d} className="px-1 pb-1 font-bold uppercase" style={{ color: TYPE_COLOR[d] }}>
                  {d.slice(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TYPES.map((a) => (
              <tr key={a}>
                <th className="pr-1 text-left font-bold uppercase" style={{ color: TYPE_COLOR[a] }}>
                  {a.slice(0, 3)}
                </th>
                {TYPES.map((d) => {
                  const m = multiplier(a, d)
                  const hl = mode === 'attack' ? sel[0] === a : sel.includes(d)
                  return (
                    <td key={d} className={`h-7 w-8 rounded ${cellStyle(m)} ${hl ? 'outline outline-2 outline-white' : ''}`}>
                      {m === 1 ? '' : m === 1.6 ? '1.6' : m === 0.625 ? '.63' : '.39'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
