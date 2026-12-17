import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'
import pokemon from './data/pokemon.json'
import SpringCheck from './components/SpringCheck'
import { art } from './lib/art'
import { CATCHES, cp } from './lib/cp'
import { TYPES } from './lib/types'
import type { Flags } from './lib/useCollection'
import { attack, byId, evolution, forms, moveName, pvp, type Form } from './lib/go'
import { getMatchups, group } from './lib/matchups'
import { TypeBadge as Badge } from './TypeBadge'

const LEAGUES: Record<string, string> = { 1500: 'Great League', 2500: 'Ultra League', 10000: 'Master League' }

const isElite = (f: Form, move: string) => !!f.elite?.some((id) => moveName(id) === move)
function Move({ form, name }: { form: Form; name: string }) {
  return (
    <span className="rounded-md bg-dex-panel px-2 py-1 font-bold">
      {name}{isElite(form, name) && <span className="ml-1 text-[10px] text-yellow-300">Elite TM</span>}
    </span>
  )
}

// The whole family as evolution stages: [[4], [5], [6]].
function stages(dex: number) {
  let root = dex
  for (let i = 0; i < 3 && evolution[root]?.from; i++) root = evolution[root].from!
  const out = [[root]]
  for (let next = evolution[root]?.to ?? []; next.length && out.length < 4; next = next.flatMap((d) => evolution[d]?.to ?? []))
    out.push(next)
  return out
}

export default function Detail({
  id, flags, toggle,
}: { id: number; flags: Flags; toggle: (id: number, f: keyof Flags) => void }) {
  const nav = useNavigate()
  const p = pokemon.find((x) => x.id === id)
  if (!p) return null
  const groups = group(getMatchups(p.types))
  // The default form, or the first listed one for species that only have named forms.
  const form = forms.find((f) => f.dex === id && !/_(shadow|mega|primal)/.test(f.id)) ?? byId.get(p.name)
  const best = form && attack(form)
  const ranked = form ? Object.entries(LEAGUES).flatMap(([league, label]) => {
    const i = pvp[league].findIndex((r) => r.id === form.id)
    return i < 0 ? [] : [{ label, rank: i + 1, moves: pvp[league][i].moves }]
  }) : []
  const family = stages(id)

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
            <div key={f} className="flex flex-1 justify-center rounded-lg bg-dex-dark">
              <SpringCheck
                label={f === 'caught' ? 'Caught' : 'Shiny'} strike="none" fontSize={14} boxSize={24} boxRadius={12}
                fillColor={f === 'caught' ? '#e3350d' : '#f7d02c'} checkColor={f === 'caught' ? '#ffffff' : '#111111'}
                doneOpacity={1} checked={!!flags[f]} onChange={() => toggle(p.id, f)}
              />
            </div>
          ))}
        </div>

        {form ? (
          <>
            <h3 className="mt-5 font-display text-[10px] text-dex-lens">POKÉMON GO STATS</h3>
            <div className="mt-2 space-y-1">
              {([['ATK', form.atk], ['DEF', form.def], ['STA', form.hp]] as const).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-white/60">{k}</span>
                  <span className="w-8 text-right">{v}</span>
                  <div className="h-2 flex-1 rounded bg-dex-dark">
                    <motion.div className="h-2 rounded bg-dex-lens" initial={{ width: 0 }}
                      animate={{ width: `${Math.min(v / 4, 100)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
                  </div>
                </div>
              ))}
            </div>
            {best && (
              <>
                <h3 className="mt-5 font-display text-[10px] text-dex-lens">BEST MOVESET</h3>
                <ul className="mt-2 space-y-2 text-xs">
                  {[
                    { label: 'Raids & gyms', moves: [moveName(best.fast), moveName(best.charged)] },
                    // A second type's own moveset, when it differs from the overall one.
                    ...form.types.flatMap((t) => {
                      const a = attack(form, [], t)
                      return a && (a.fast !== best.fast || a.charged !== best.charged)
                        ? [{ label: `As a ${t[0].toUpperCase()}${t.slice(1)} attacker`, moves: [moveName(a.fast), moveName(a.charged)] }] : []
                    }),
                    ...ranked.map((r) => ({ label: `${r.label} · #${r.rank}`, moves: r.moves })),
                  ].map((row) => (
                    <li key={row.label} className="rounded-lg bg-dex-dark p-2">
                      <div className="mb-1 text-white/50">{row.label}</div>
                      <div className="flex flex-wrap gap-1">{row.moves.map((m) => <Move key={m} form={form} name={m} />)}</div>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-[11px] text-white/40">The first move is the fast one. PvP rows show only for each league's top 50.</p>
              </>
            )}

            <h3 className="mt-5 font-display text-[10px] text-dex-lens">CATCH CP</h3>
            <table className="mt-2 w-full text-left text-xs">
              <thead className="text-white/50">
                <tr><th className="py-1">Caught from</th><th className="text-right text-green-400">100% IV</th><th className="text-right">Lowest</th></tr>
              </thead>
              <tbody>
                {CATCHES.map((c) => (
                  <tr key={c.from} className="border-t border-white/10">
                    <td className="py-1.5">{c.from} <span className="text-white/40">Lv {c.level}</span></td>
                    <td className="text-right text-sm font-bold text-green-400">{cp(form, c.level, 15)}</td>
                    <td className="text-right text-white/70">{cp(form, c.level, c.min)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-[11px] text-white/40">Max CP at level 50 with 100% IV: {cp(form, 50, 15)}.</p>
          </>
        ) : (
          <p className="mt-4 text-center text-sm text-white/60">Not in Pokémon GO yet.</p>
        )}

        {family.length > 1 && (
          <>
            <h3 className="mt-5 font-display text-[10px] text-dex-lens">EVOLUTION</h3>
            <div className="mt-2 flex items-center justify-center gap-1">
              {family.map((stage, i) => (
                <div key={i} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden className="text-white/40">→</span>}
                  <div className="flex flex-wrap justify-center gap-1">
                    {stage.map((d) => (
                      <Link key={d} to={`/pokemon/${d}`} aria-current={d === id}
                        className={`rounded-lg p-1 text-center text-[11px] capitalize ${d === id ? 'bg-dex-dark' : ''}`}>
                        <img src={art(d)} alt="" loading="lazy" className="mx-auto h-14 w-14 object-contain" />
                        {pokemon[d - 1]?.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {([
          ['WEAK TO', 'Takes more damage from', groups.filter(([m]) => m > 1), 'border-red-400/50', 'text-red-400'],
          ['RESISTS', 'Takes less damage from', groups.filter(([m]) => m < 1), 'border-green-400/50', 'text-green-400'],
        ] as const).map(([title, hint, rows, border, color]) => !!rows.length && (
          <section key={title} className={`mt-3 rounded-xl border-2 p-3 ${border}`}>
            <h3 className={`font-display text-[10px] ${color}`}>{title}</h3>
            <p className="mt-1 text-[11px] text-white/50">{hint}</p>
            <div className="mt-2 space-y-2">
              {rows.map(([m, types]) => (
                <div key={m} className="flex items-center gap-2">
                  <span className={`w-14 shrink-0 text-sm font-bold ${color}`}>{m}×</span>
                  <div className="flex flex-wrap gap-1">{types.map((t) => <Badge key={t} t={t} />)}</div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <section className="mt-3 rounded-xl border-2 border-dex-lens/50 p-3">
          <h3 className="font-display text-[10px] text-dex-lens">STRONG AGAINST</h3>
          <p className="mt-1 text-[11px] text-white/50">Its own-type moves deal 1.6× to</p>
          <div className="mt-2 space-y-2">
            {p.types.map((own) => {
              const hits = TYPES.filter((t) => (getMatchups([t])[own] ?? 1) > 1)
              return (
                <div key={own} className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-xs font-bold capitalize">{own}</span>
                  <span aria-hidden className="text-white/40">→</span>
                  <div className="flex flex-wrap gap-1">
                    {hits.length ? hits.map((t) => <Badge key={t} t={t} />) : <span className="text-xs text-white/50">nothing</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </motion.div>
    </motion.div>
  )
}
