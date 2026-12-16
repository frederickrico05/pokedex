import { useState } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { art } from './lib/art'
import { byId, pvp } from './lib/go'
import { TypeBadge } from './TypeBadge'

const LEAGUES = [['1500', 'Great'], ['2500', 'Ultra'], ['10000', 'Master']] as const

export default function Pvp() {
  const [league, setLeague] = useState<string>('1500')
  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 border-b-4 border-dex-red pb-3 font-display text-sm">PVP RANKINGS</h1>
      <div role="tablist" className="mb-4 inline-flex rounded-lg bg-dex-panel p-1">
        {LEAGUES.map(([cp, name]) => (
          <button key={cp} role="tab" aria-selected={league === cp} onClick={() => setLeague(cp)}
            className="relative rounded-md px-4 py-1.5 text-sm font-bold">
            {league === cp && <motion.span layoutId="league" className="absolute inset-0 rounded-md bg-dex-red" />}
            <span className="relative">{name}</span>
          </button>
        ))}
      </div>
      <ol className="space-y-2">
        {pvp[league].map((r, i) => {
          const f = byId.get(r.id)
          return f && (
            <li key={r.id}>
              <Link to={`/pokemon/${f.dex}`} className="flex items-center gap-3 rounded-2xl bg-dex-panel p-3">
                <span className="w-7 shrink-0 font-display text-[10px] text-dex-lens">{i + 1}</span>
                <img src={art(f.dex)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{f.name}</div>
                  <div className="mt-1 flex flex-wrap gap-1">{f.types.map((t) => <TypeBadge key={t} t={t} />)}</div>
                  <div className="mt-1 text-xs text-white/60">{r.moves.join(' · ')}</div>
                </div>
                <span className="shrink-0 text-xs text-white/50">{r.score}</span>
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-center text-[11px] text-white/40">
        Rankings by <a className="underline" href="https://pvpoke.com" target="_blank" rel="noreferrer">PvPoke</a>.
      </p>
    </div>
  )
}
