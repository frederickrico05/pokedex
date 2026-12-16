import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import pokemon from './data/pokemon.json'
import { TYPES, TYPE_COLOR } from './lib/types'
import { useCollection } from './lib/useCollection'

const art = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`

export default function App() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [missing, setMissing] = useState(false)
  const { data, toggle } = useCollection()

  const list = useMemo(
    () =>
      pokemon.filter(
        (p) =>
          p.name.includes(q.toLowerCase()) &&
          (!type || p.types.includes(type)) &&
          (!missing || !data[p.id]?.caught),
      ),
    [q, type, missing, data],
  )
  const caught = Object.values(data).filter((f) => f.caught).length

  return (
    <div className="mx-auto max-w-6xl p-4">
      <header className="sticky top-0 z-10 -mx-4 mb-4 border-b-4 border-dex-red bg-dex-dark/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full border-4 border-white bg-dex-lens shadow-[0_0_16px_var(--color-dex-lens)]" />
          <h1 className="font-display text-sm">POKÉDEX GO</h1>
          <span className="ml-auto font-display text-xs text-dex-lens">
            {caught}/{pokemon.length}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Pokémon…"
            className="min-w-0 flex-1 rounded-lg bg-dex-panel px-3 py-2 outline-none focus:ring-2 focus:ring-dex-lens"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-lg bg-dex-panel px-2 py-2 capitalize"
          >
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button
            onClick={() => setMissing((m) => !m)}
            className={`rounded-lg px-3 py-2 ${missing ? 'bg-dex-red' : 'bg-dex-panel'}`}
          >
            Missing only
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.map((p) => {
          const f = data[p.id] ?? {}
          return (
            <motion.button
              key={p.id}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => toggle(p.id, 'caught')}
              className="card relative rounded-2xl bg-dex-panel p-3 text-left"
              style={{ opacity: f.caught ? 1 : 0.55 }}
              aria-pressed={!!f.caught}
              aria-label={`${p.name}, ${f.caught ? 'caught' : 'not caught'}`}
            >
              <span className="text-xs text-white/50">#{String(p.id).padStart(4, '0')}</span>
              {f.caught && <span className="absolute right-3 top-3 text-dex-red">●</span>}
              <img src={art(p.id)} alt="" loading="lazy" className="mx-auto h-28 w-28 object-contain" />
              <div className="mt-1 text-sm font-semibold capitalize">{p.name}</div>
              <div className="mt-1 flex gap-1">
                {p.types.map((t) => (
                  <span
                    key={t}
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-black"
                    style={{ background: TYPE_COLOR[t] }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
