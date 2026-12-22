import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { HugeiconsIcon } from '@hugeicons/react'
import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { motion } from 'motion/react'
import pokemon from './data/pokemon.json'
import SwipeToast from './components/SwipeToast'
import { PageHeader, Section, card, field, label, primaryBtn } from './components/ui'
import { art } from './lib/art'
import { useSession } from './lib/auth'
import { ivPercent, parseExport, type Mon } from './lib/csv'
import { useT } from './lib/i18n'
import { supabase } from './lib/supabase'
import { useCollection } from './lib/useCollection'
import { Pokeball } from './Pokeball'

const TEAMS: Record<string, string> = { mystic: '#3b82f6', valor: '#ef4444', instinct: '#eab308' }
const NAMES = new Map(pokemon.map((p) => [p.name, p.id]))
const GENS = [...new Set(pokemon.map((p) => p.gen))]
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
// ponytail: the cap was raised to 80; a typo guard only, so widen it here if Niantic raises it again.
const MAX_LEVEL = 80

type Trainer = { code?: string; level?: number }
const groupCode = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, '$1 ')

export default function Profile() {
  const t = useT()
  const session = useSession()
  const uid = session?.user.id
  const client = useQueryClient()
  const { data, markCaught } = useCollection(uid)
  const [isPublic, setPublic] = useState(false)
  const [username, setUsername] = useState('')
  const [team, setTeam] = useState('')
  const [level, setLevel] = useState('')
  const [code, setCode] = useState('')
  const [mons, setMons] = useState<Mon[]>([])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [importMsg, setImport] = useState<{ id: number; ok: boolean; text: string } | null>(null)
  // A new id restarts the toast and its timer, even for a repeated message.
  const setImportMsg = (text: string | null, ok = false) => setImport(text === null ? null : { id: Date.now(), ok, text })
  const [dragging, setDragging] = useState(false)

  // Level and code have no column of their own; they live with the account's other settings.
  const saved = useQuery({
    queryKey: ['trainer', uid], enabled: !!uid && !!supabase,
    queryFn: async (): Promise<Trainer> => (await supabase!.auth.getUser()).data.user?.user_metadata.trainer ?? {},
  })
  useEffect(() => {
    if (!saved.data) return
    setLevel(saved.data.level ? String(saved.data.level) : '')
    setCode(saved.data.code ?? '')
  }, [saved.data])

  // A file dropped just outside the box would otherwise make the browser open it and leave the app.
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', stop)
    window.addEventListener('drop', stop)
    return () => { window.removeEventListener('dragover', stop); window.removeEventListener('drop', stop) }
  }, [])

  useEffect(() => {
    if (!supabase || !uid) return
    supabase.from('profiles').select('*').eq('id', uid).maybeSingle().then(({ data }) => {
      if (!data) return
      setUsername(data.username ?? ''); setTeam(data.team ?? ''); setPublic(data.is_public)
    })
    supabase.from('imports').select('mons').eq('user_id', uid).maybeSingle().then(({ data, error }) => {
      if (error) setImportMsg('Import storage is not set up yet (run supabase/imports.sql).')
      else if (data) setMons(data.mons)
    })
  }, [uid])

  if (!session || !supabase) return null

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const digits = code.replace(/\s/g, '')
    if (digits && !/^\d{12}$/.test(digits)) return setMsg({ ok: false, text: t('profile.badCode') })
    const lv = level ? Number(level) : undefined
    if (lv !== undefined && !(Number.isInteger(lv) && lv >= 1 && lv <= MAX_LEVEL)) return setMsg({ ok: false, text: t('profile.badLevel') })

    const { error } = await supabase!.from('profiles').upsert({
      id: uid, username: username || null, team: team || null, is_public: isPublic,
      updated_at: new Date().toISOString(),
    })
    if (error) return setMsg({ ok: false, text: error.code === '23505' ? t('profile.taken') : error.message })
    const trainer: Trainer = { code: digits || undefined, level: lv }
    const meta = await supabase!.auth.updateUser({ data: { trainer } })
    if (meta.error) return setMsg({ ok: false, text: meta.error.message })
    client.setQueryData(['trainer', uid], trainer)
    setCode(digits)
    setMsg({ ok: true, text: t('common.saved') })
  }

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* no clipboard access */ }
  }

  const importFile = async (file: File | undefined) => {
    if (!file) return
    if (!/\.csv$/i.test(file.name)) return setImportMsg('Please choose a .csv file.')
    if (file.size > 2_000_000) return setImportMsg('That file is over 2 MB.')
    const found = parseExport(await file.text(), NAMES)
    if (!found.length) return setImportMsg("Couldn't find any Pokémon. Is this a CSV export from Poke Genie?")
    const { error } = await supabase!.from('imports')
      .upsert({ user_id: uid, mons: found, updated_at: new Date().toISOString() })
    if (error) return setImportMsg(`Could not save: ${error.message}`)
    setMons(found)
    markCaught([...new Set(found.map((m) => m.dex))])
    setImportMsg(`Imported ${found.length} Pokémon.`, true)
  }

  const caught = pokemon.filter((p) => data[p.id]?.caught)
  const best = [...mons].sort((a, b) => (ivPercent(b) ?? -1) - (ivPercent(a) ?? -1) || b.cp - a.cp).slice(0, 60)
  const color = TEAMS[team] ?? '#e3350d'
  const savedLevel = saved.data?.level
  const savedCode = saved.data?.code

  return (
    <div className="mx-auto max-w-2xl p-4 pb-12">
      <PageHeader title={t('profile.title')} sub={t('profile.sub')} />

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="mb-4 overflow-hidden rounded-2xl text-white shadow-lg"
        style={{ background: `linear-gradient(135deg, ${color}, ${color}aa 60%, #1a1f36)` }}>
        <div className="flex items-center gap-4 p-5">
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-white/20 ring-2 ring-white/40"><Pokeball size={52} /></div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-extrabold">{username || t('profile.newTrainer')}</h2>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-bold">
              <span className="rounded-full bg-black/25 px-2.5 py-1">{team ? `Team ${cap(team)}` : t('profile.noTeam')}</span>
              {savedLevel && <span className="rounded-full bg-black/25 px-2.5 py-1">{t('profile.levelN', { n: savedLevel })}</span>}
            </div>
            <p className="mt-2 truncate text-xs text-white/75">{session.user.email}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 bg-black/25 px-5 py-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">{t('profile.code')}</div>
            <div className="font-mono text-lg font-bold tracking-widest">{savedCode ? groupCode(savedCode) : <span className="text-sm font-normal tracking-normal text-white/60">{t('profile.noCode')}</span>}</div>
          </div>
          {savedCode && (
            <button onClick={copyCode} aria-label={t('profile.copyCode')}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white/20 px-3 py-2 text-sm font-bold hover:bg-white/30">
              <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={16} />{copied ? t('common.copied') : t('common.copy')}
            </button>
          )}
        </div>
      </motion.section>

      <section className="mb-4 grid grid-cols-3 gap-3 text-center">
        {[[t('profile.caught'), caught.length], [t('profile.shiny'), pokemon.filter((p) => data[p.id]?.shiny).length],
          [t('profile.hundo'), mons.filter((m) => ivPercent(m) === 100).length]].map(([name, n]) => (
          <div key={name} className="rounded-2xl bg-dex-panel p-3">
            <div className="text-2xl font-extrabold text-dex-lens">{n}</div>
            <div className="mt-0.5 text-xs text-dex-text/60">{name}</div>
          </div>
        ))}
      </section>

      <Section title={t('profile.card')}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label htmlFor="trainer-name" className={label}>{t('profile.name')}</label>
            <input id="trainer-name" value={username} onChange={(e) => setUsername(e.target.value)}
              pattern="[a-zA-Z0-9_]{3,20}" title={t('profile.nameHint')} className={field} />
            <p className="mt-1 text-xs text-dex-text/50">{t('profile.nameHint')}</p>
          </div>

          <div>
            <span className={label}>{t('profile.team')}</span>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label={t('profile.team')}>
              {[['', t('profile.noTeam')], ...Object.keys(TEAMS).map((k) => [k, cap(k)])].map(([k, text]) => (
                <button key={k} type="button" onClick={() => setTeam(k)} aria-pressed={team === k}
                  className="rounded-xl px-1 py-2.5 text-xs font-bold ring-1 transition"
                  style={team === k
                    ? { background: TEAMS[k] ?? '#64748b', color: k === 'instinct' ? '#111' : '#fff', borderColor: 'transparent', boxShadow: `0 0 0 2px ${TEAMS[k] ?? '#64748b'}` }
                    : { boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--color-dex-text) 12%, transparent)' }}>
                  {text}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="trainer-level" className={label}>{t('profile.level')}</label>
              <input id="trainer-level" type="number" inputMode="numeric" min={1} max={MAX_LEVEL} value={level}
                onChange={(e) => setLevel(e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="trainer-code" className={label}>{t('profile.code')}</label>
              <input id="trainer-code" inputMode="numeric" autoComplete="off" value={groupCode(code.replace(/\D/g, '').slice(0, 12))}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 12))} placeholder="0000 0000 0000" className={`${field} font-mono tracking-widest`} />
              <p className="mt-1 text-xs text-dex-text/50">{t('profile.codeHint')}</p>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} className="h-4 w-4 accent-dex-red" />
            {t('profile.public')}
          </label>
          <button className={`${primaryBtn} w-full`}>{t('common.save')}</button>
          {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-green-600' : 'text-red-500'}`}>{msg.text}</p>}
        </form>
      </Section>

      <Section title={t('profile.progress')}>
        <div className="space-y-2">
          {GENS.map((g) => {
            const have = caught.filter((p) => p.gen === g).length
            const total = pokemon.filter((p) => p.gen === g).length
            return (
              <div key={g} className="flex items-center gap-3 text-xs">
                <span className="w-14 text-dex-text/60">{t('profile.gen', { n: g })}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-dex-dark">
                  <motion.div className="h-2 rounded-full bg-dex-lens" initial={{ width: 0 }} animate={{ width: `${(have / total) * 100}%` }} />
                </div>
                <span className="w-16 text-right font-semibold">{have}/{total}</span>
              </div>
            )
          })}
        </div>
      </Section>

      <section className={card}>
        <h2 className="text-base font-bold">{t('profile.pokemon')}</h2>
        <p className="mt-0.5 text-sm text-dex-text/60">{t('profile.importText')}</p>
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); importFile(e.dataTransfer.files[0]) }}
          className={`mt-4 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-6 text-center transition focus-within:ring-2 focus-within:ring-dex-lens ${dragging ? 'scale-[1.02] border-dex-lens bg-dex-lens/15' : 'border-dex-text/20 hover:border-dex-red hover:bg-dex-red/5'}`}
        >
          <span aria-hidden className="text-3xl">📄</span>
          <span className="font-bold">{dragging ? t('profile.dropping') : t('profile.drop')}</span>
          <span className="text-xs text-dex-text/50">{t('profile.dropNote')}</span>
          <input type="file" accept=".csv,text/csv" className="sr-only"
            onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {best.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 text-sm font-bold">{t('profile.best', { n: best.length, total: mons.length })}</h3>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {best.map((m, i) => (
                <li key={i} className="flex items-center gap-2 rounded-xl bg-dex-dark p-2">
                  <img src={art(m.dex)} alt="" loading="lazy" className="h-10 w-10 object-contain" />
                  <div className="min-w-0 text-xs">
                    <div className="truncate font-bold capitalize">{pokemon[m.dex - 1]?.name}</div>
                    <div className="text-dex-text/60">CP {m.cp} · {ivPercent(m) === null ? 'IV ?' : `${ivPercent(m)}%`}</div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {importMsg && (
        <SwipeToast
          key={importMsg.id} title={importMsg.ok ? 'Import complete' : 'Import problem'} description={importMsg.text}
          icon={<span aria-hidden>{importMsg.ok ? '✅' : '⚠️'}</span>}
          background="#1a1f36" color="#e8ecff" fuseColor={importMsg.ok ? '#3fa9f5' : '#e3350d'}
          duration={6000} onClose={() => setImport(null)}
        />
      )}
    </div>
  )
}
