import { useState } from 'react'
import { art } from './lib/art'
import { Tabs, card, field, quietBtn } from './components/ui'
import { gameSearch, gradeOf, pvpGoals, pvpRank, rateBattle, sharedWeaknesses } from './lib/goals'
import { byId, forms, pvp, type Form } from './lib/go'
import { useT, type Key } from './lib/i18n'
import { useTeams } from './MyTeams'
import { TypeBadge } from './TypeBadge'

const LEAGUES = ['1500', '2500', '10000'] as const
const ROLES = ['battle.lead', 'battle.switch', 'battle.closer'] as const satisfies readonly Key[]
const GRADE: Record<string, string> = { S: 'bg-yellow-300 text-black', A: 'bg-green-400 text-black', B: 'bg-dex-lens text-white', C: 'bg-orange-400 text-black', D: 'bg-dex-text/20' }

export default function BattleTeams({ teams, roadmap }: { teams: ReturnType<typeof useTeams>; roadmap: string }) {
  const t = useT()
  const [league, setLeague] = useState<(typeof LEAGUES)[number]>('1500')
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState('')

  const key = `gbl${league}`
  // Until you edit it, the Great League team is the one in your roadmap.
  const seeded = league === '1500' ? pvpGoals(roadmap).map((f) => f.id) : []
  const ids = teams.saved?.[key] ?? seeded
  const team = ids.flatMap((id) => byId.get(id) ?? [])
  const full = team.length >= 3
  const set = (next: string[]) => teams.setTeam(key, next)

  const q = query.trim().toLowerCase()
  const score = (f: Form) => pvpRank(league, f)?.score ?? -1
  const results = (q
    ? forms.filter((f) => f.name.toLowerCase().includes(q) && !f.id.endsWith('_shadow')).sort((a, b) => score(b) - score(a))
    : pvp[league].flatMap((r) => byId.get(r.id) ?? [])
  ).slice(0, 12)

  const rating = rateBattle(team, league)
  const weak = sharedWeaknesses(team)
  const cap = league === '10000' ? t('battle.noCap') : t('battle.cap', { cp: Number(league).toLocaleString() })

  const copy = async () => {
    const text = gameSearch(team)
    try { await navigator.clipboard.writeText(text); setCopied(`${t('common.copied')}: ${text}`) } catch { setCopied(text) }
  }

  return (
    <>
      <p className="mb-3 text-sm text-dex-text/70">{t('battle.intro')}</p>
      <Tabs tabs={LEAGUES.map((l) => [l, t(`league.${l}`)] as const)} value={league} onChange={(l) => { setLeague(l); setQuery(''); setCopied('') }} className="mb-3" />

      <section className={card}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{t(`league.${league}`)}</h2>
            <p className="text-sm font-semibold text-dex-lens">{cap}</p>
          </div>
          {rating && (
            <div className="flex items-center gap-2 text-right">
              <div>
                <div className="text-xs text-dex-text/60">{t('battle.rating')}</div>
                <div className="text-lg font-extrabold">{rating.score}/100</div>
              </div>
              <span className={`grid h-10 w-10 place-items-center rounded-xl text-lg font-extrabold ${GRADE[gradeOf(rating.score)]}`}>{rating.grade}</span>
            </div>
          )}
        </div>

        <ul className="grid grid-cols-3 gap-2">
          {ROLES.map((role, i) => {
            const f = team[i]
            const r = f && pvpRank(league, f)
            return (
              <li key={role} className={`relative flex min-h-44 flex-col rounded-xl p-2 text-center text-xs ${f ? 'bg-dex-dark' : 'border-2 border-dashed border-dex-text/15'}`}>
                <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-dex-text/45">{t(role)}</span>
                {f ? (
                  <>
                    <button onClick={() => set(ids.filter((_, j) => j !== i))} aria-label={`${t('common.remove')} ${f.name}`}
                      className="absolute right-1 top-1 h-6 w-6 rounded-full bg-dex-text/10 hover:bg-dex-red hover:text-white">×</button>
                    <img src={art(f.dex)} alt="" loading="lazy" className="mx-auto h-14 w-14 object-contain" />
                    <div className="break-words font-bold">{f.name}</div>
                    <div className="mt-1 flex flex-wrap justify-center gap-1">{f.types.map((x) => <TypeBadge key={x} t={x} />)}</div>
                    {r ? (
                      <>
                        <div className="mt-1.5 font-semibold text-dex-lens">{t('battle.rank', { n: r.rank, s: r.score })}</div>
                        <div className="text-dex-text/55">{r.moves.join(' · ')}</div>
                      </>
                    ) : <div className="mt-1.5 text-dex-text/50">{t('battle.unranked')}</div>}
                  </>
                ) : <span className="m-auto text-dex-text/30">{t('common.empty')}</span>}
              </li>
            )
          })}
        </ul>

        {!!team.length && (
          <p className="mt-3 text-xs text-dex-text/60">
            {rating ? t('battle.ratingNote') : t('battle.noRating')}{' '}
            {team.length > 1 && (weak.length
              ? <>{t('battle.weak', { types: '' })}{' '}<span className="inline-flex flex-wrap gap-1 align-middle">{weak.map((w) => <TypeBadge key={w} t={w} />)}</span></>
              : t('battle.noWeak'))}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={copy} disabled={!team.length} className={quietBtn}>{t('battle.copySearch')}</button>
          <button onClick={() => set([])} disabled={!team.length} className={quietBtn}>{t('common.clear')}</button>
        </div>
        {copied && <p role="status" className="mt-1.5 break-words text-xs text-dex-lens">{copied}</p>}
        {league !== '10000' && <p className="mt-3 text-xs text-dex-text/50">{t('battle.tip')} {t('battle.eligible')}</p>}
      </section>

      <section className={`${card} mt-4`}>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('battle.search')}
          aria-label={t('battle.search')} className={field} />
        <p className="my-2 text-xs text-dex-text/50">{full ? t('battle.full') : q ? t('common.add') : t('battle.best')}</p>
        <ul className="grid grid-cols-3 gap-2">
          {results.map((f) => {
            // A real team can't field the same species twice.
            const dup = team.some((m) => m.dex === f.dex)
            return (
              <li key={f.id}>
                <button disabled={full || dup} onClick={() => { set([...ids, f.id]); setQuery('') }}
                  className="h-full w-full rounded-xl bg-dex-dark p-2 text-center text-xs ring-1 ring-dex-text/10 transition hover:ring-dex-text/30 disabled:opacity-40">
                  <img src={art(f.dex)} alt="" loading="lazy" className="mx-auto h-10 w-10 object-contain" />
                  <span className="block break-words font-bold">{f.name}</span>
                  {pvpRank(league, f) && <span className="text-dex-lens">#{pvpRank(league, f)!.rank}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
