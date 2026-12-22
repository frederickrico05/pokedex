import { useState } from 'react'
import { motion } from 'motion/react'
import { PageHeader } from './components/ui'
import { useT } from './lib/i18n'
import { getMatchups, group, multiplier } from './lib/matchups'
import { TYPES, TYPE_COLOR } from './lib/types'
import { TypeBadge } from './TypeBadge'

const cellStyle = (m: number) =>
  m > 1 ? 'bg-green-500/80 text-black' : m < 0.5 ? 'bg-red-900/80 text-white' : m < 1 ? 'bg-orange-500/70 text-black' : ''

const Chips = ({ types }: { types: string[] }) => (
  <div className="flex flex-wrap items-center gap-1">{types.map((t) => <TypeBadge key={t} t={t} />)}</div>
)

/** A label and its chips on one baseline; every row in a box shares the label width. */
const Row = ({ label, wide = false, children }: { label: React.ReactNode; wide?: boolean; children: React.ReactNode }) => (
  <div className={`grid items-center gap-x-3 ${wide ? 'grid-cols-[7.5rem_1fr]' : 'grid-cols-[4.5rem_1fr]'}`}>
    <div className="flex items-center text-sm font-bold">{label}</div>
    {children}
  </div>
)

function Panel({ title, hint, color, children }: { title: string; hint: string; color: string; children: React.ReactNode }) {
  return (
    <motion.section layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-dex-panel p-4">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />{title}
      </h2>
      <p className="mb-3 mt-0.5 pl-[18px] text-xs text-dex-text/60">{hint}</p>
      <div className="space-y-3">{children}</div>
    </motion.section>
  )
}

export default function Types() {
  const t = useT()
  const [sel, setSel] = useState<string[]>(['water'])

  // One type, or two for a dual-type Pokémon. A third pick replaces the oldest.
  const pick = (type: string) =>
    setSel((s) => (s.includes(type) ? (s.length > 1 ? s.filter((x) => x !== type) : s) : [...s.slice(-1), type]))

  const weakTo = group(getMatchups(sel)).filter(([m]) => m > 1)
  const resists = group(getMatchups(sel)).filter(([m]) => m < 1)
  const none = <p className="text-sm text-dex-text/50">{t('types.none')}</p>

  return (
    <div className="mx-auto max-w-6xl p-4 pb-12">
      <PageHeader title={t('nav.types')} sub={t('types.pick')} />

      <div className="flex flex-wrap gap-2">
        {TYPES.map((type) => (
          <button key={type} onClick={() => pick(type)} aria-pressed={sel.includes(type)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase text-black transition ${sel.includes(type) ? 'scale-105 ring-4 ring-dex-text/80' : 'opacity-55 hover:opacity-90'}`}
            style={{ background: TYPE_COLOR[type] }}>
            {type}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <Panel title={t('types.strong')} hint={t('types.strongHint')} color="#16a34a">
          {sel.map((own) => {
            const hits = TYPES.filter((d) => multiplier(own, d) > 1)
            return <Row key={own} label={<TypeBadge t={own} />}>{hits.length ? <Chips types={hits} /> : none}</Row>
          })}
        </Panel>

        <Panel title={t('types.weakAgainst')} hint={t('types.weakAgainstHint')} color="#ea580c">
          {sel.map((own) => {
            const less = TYPES.filter((d) => multiplier(own, d) === 0.625)
            const barely = TYPES.filter((d) => multiplier(own, d) < 0.5)
            return (
              <div key={own} className="space-y-2">
                <Row wide label={<TypeBadge t={own} />}>{less.length ? <Chips types={less} /> : barely.length ? <span className="text-xs text-dex-text/40">-</span> : none}</Row>
                {!!barely.length && (
                  <Row wide label={<span className="text-xs font-medium text-dex-text/60">{t('types.immune')}</span>}><Chips types={barely} /></Row>
                )}
              </div>
            )
          })}
        </Panel>

        <Panel title={t('types.weakTo')} hint={t('types.weakToHint')} color="#dc2626">
          {weakTo.length ? weakTo.map(([m, types]) => (
            <Row key={m} label={<span className="text-red-500">{m}×</span>}><Chips types={types} /></Row>
          )) : none}
        </Panel>

        <Panel title={t('types.resists')} hint={t('types.resistsHint')} color="#2563eb">
          {resists.length ? [...resists].reverse().map(([m, types]) => (
            <Row key={m} label={<span className="text-blue-500">{m}×</span>}><Chips types={types} /></Row>
          )) : none}
        </Panel>
      </div>

      <h2 className="mb-1 mt-8 text-base font-bold">{t('types.full')}</h2>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-dex-text/70" aria-label={t('types.legend')}>
        {[['bg-green-500/80', t('types.super')], ['bg-orange-500/70', t('types.res')], ['bg-red-900/80', t('types.imm')]].map(([c, text]) => (
          <span key={text} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${c}`} />{text}</span>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl bg-dex-panel p-2">
        <table className="border-separate border-spacing-0.5 text-center text-[10px]">
          <thead>
            <tr>
              <th />
              {TYPES.map((d) => (
                <th key={d} className={`rounded px-1 pb-1 font-bold uppercase ${sel.includes(d) ? 'bg-dex-text/10' : ''}`} style={{ color: TYPE_COLOR[d] }}>{d.slice(0, 3)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TYPES.map((a) => (
              <tr key={a}>
                <th className={`rounded pr-1 text-left font-bold uppercase ${sel.includes(a) ? 'bg-dex-text/10' : ''}`} style={{ color: TYPE_COLOR[a] }}>{a.slice(0, 3)}</th>
                {TYPES.map((d) => {
                  const m = multiplier(a, d)
                  return (
                    <td key={d} className={`h-7 w-8 rounded ${cellStyle(m)} ${sel.includes(a) || sel.includes(d) ? (m === 1 ? 'bg-dex-text/10' : 'outline outline-2 outline-dex-text/50') : ''}`}>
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
