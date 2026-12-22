import { useState } from 'react'
import { PageHeader, Tabs } from './components/ui'
import { useT } from './lib/i18n'
import { Link } from 'react-router-dom'
import { art } from './lib/art'
import { byId, pvp } from './lib/go'
import { TypeBadge } from './TypeBadge'

const LEAGUES = [['1500'], ['2500'], ['10000']] as const

export default function Pvp() {
  const t = useT()
  const [league, setLeague] = useState<string>('1500')
  return (
    <div className="mx-auto max-w-2xl p-4">
      <PageHeader title={t('nav.pvp')} sub={league === '10000' ? t('battle.noCap') : t('battle.cap', { cp: Number(league).toLocaleString() })} />
      <Tabs className="mb-4" value={league} onChange={setLeague} tabs={LEAGUES.map(([cp]) => [cp, t(`league.${cp}`)] as const)} />
      <ol className="space-y-2">
        {pvp[league].map((r, i) => {
          const f = byId.get(r.id)
          return f && (
            <li key={r.id}>
              <Link to={`/pokemon/${f.dex}`} className="flex items-center gap-3 rounded-2xl bg-dex-panel p-3">
                <span className="w-7 shrink-0 text-sm font-bold text-dex-lens">{i + 1}</span>
                <img src={art(f.dex)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{f.name}</div>
                  <div className="mt-1 flex flex-wrap gap-1">{f.types.map((t) => <TypeBadge key={t} t={t} />)}</div>
                  <div className="mt-1 text-xs text-dex-text/60">{r.moves.join(' · ')}</div>
                </div>
                <span className="shrink-0 text-xs text-dex-text/50">{r.score}</span>
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-center text-[11px] text-dex-text/40">
        Rankings by <a className="underline" href="https://pvpoke.com" target="_blank" rel="noreferrer">PvPoke</a>.
      </p>
    </div>
  )
}
