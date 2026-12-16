import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import { art } from './lib/art'
import { getMatchups } from './lib/matchups'
import { TYPE_COLOR } from './lib/types'
import type { Flags } from './lib/useCollection'

const STAT_LABEL: Record<string, string> = {
  hp: 'HP', attack: 'ATK', defense: 'DEF',
  'special-attack': 'SpA', 'special-defense': 'SpD', speed: 'SPD',
}

const Badge = ({ t }: { t: string }) => (
  <span
    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-black"
    style={{ background: TYPE_COLOR[t] }}
  >
    {t}
  </span>
)

// Group attacking types by the multiplier they deal, strongest first.
function groupMatchups(types: string[]) {
  const groups = new Map<number, string[]>()
  for (const [atk, m] of Object.entries(getMatchups(types))) {
    if (Math.abs(m - 1) < 1e-9) continue
    const key = +m.toFixed(3)
    groups.set(key, [...(groups.get(key) ?? []), atk])
  }
  return [...groups].sort((a, b) => b[0] - a[0])
}

export default function Detail({
  id, flags, toggle,
}: { id: number; flags: Flags; toggle: (id: number, f: keyof Flags) => void }) {
  const nav = useNavigate()
  const p = pokemon.find((x) => x.id === id)
  if (!p) return null
  const groups = groupMatchups(p.types)

  return (
    <motion.div
      className="fixed inset-0 z-20 grid place-items-center bg-black/70 p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={() => nav('/')}
    >
      <motion.div
        role="dialog" aria-label={p.name}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border-4 border-dex-red bg-dex-panel p-5"
        initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <span className="font-display text-[10px] text-white/50">#{String(p.id).padStart(4, '0')}</span>
          <button onClick={() => nav('/')} aria-label="Close" className="px-2 text-xl">✕</button>
        </div>
        <motion.img
          layoutId={`art-${p.id}`} src={art(p.id)} alt={p.name}
          className="mx-auto h-48 w-48 object-contain"
        />
        <h2 className="text-center text-2xl font-bold capitalize">{p.name}</h2>
        <div className="mt-1 flex justify-center gap-1">{p.types.map((t) => <Badge key={t} t={t} />)}</div>

        <div className="mt-4 flex gap-2">
          {(['caught', 'shiny'] as const).map((f) => (
            <button
              key={f} onClick={() => toggle(p.id, f)} aria-pressed={!!flags[f]}
              className={`flex-1 rounded-lg py-2 text-sm font-bold capitalize ${flags[f] ? 'bg-dex-red' : 'bg-dex-dark'}`}
            >
              {f}
            </button>
          ))}
        </div>

        <h3 className="mt-5 font-display text-[10px] text-dex-lens">BASE STATS</h3>
        <div className="mt-2 space-y-1">
          {Object.entries(p.stats).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-xs">
              <span className="w-8 text-white/60">{STAT_LABEL[k] ?? k}</span>
              <span className="w-8 text-right">{v}</span>
              <div className="h-2 flex-1 rounded bg-dex-dark">
                <motion.div
                  className="h-2 rounded bg-dex-lens"
                  initial={{ width: 0 }} animate={{ width: `${Math.min(v / 2, 100)}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                />
              </div>
            </div>
          ))}
        </div>

        <h3 className="mt-5 font-display text-[10px] text-dex-lens">WEAK / RESISTS (Pokémon GO)</h3>
        <div className="mt-2 space-y-2">
          {groups.map(([m, types]) => (
            <div key={m} className="flex items-center gap-2">
              <span className={`w-14 shrink-0 text-sm font-bold ${m > 1 ? 'text-red-400' : 'text-green-400'}`}>
                {m}×
              </span>
              <div className="flex flex-wrap gap-1">{types.map((t) => <Badge key={t} t={t} />)}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}
