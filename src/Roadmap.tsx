import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useSession } from './lib/auth'
import { getFeed, type GameEvent } from './lib/feed'
import { parseRoadmap, toggleLine, wanted, type Block } from './lib/roadmap'
import { raidBosses } from './lib/schedule'
import { supabase } from './lib/supabase'
import SwipeToast from './components/SwipeToast'
import { PageHeader } from './components/ui'

const card = 'mb-3 rounded-2xl bg-dex-panel p-4'
const EXAMPLE = `## Raid teams
| Type | Status | Main targets |
|---|---|---|
| Dragon | 2/6 | Rayquaza |
| Water | 0/6 | Kyogre, Greninja |

## Wishlist
- [ ] Kyogre
- [ ] Mega Rayquaza
`
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export default function Roadmap({ embedded = false }: { embedded?: boolean }) {
  const uid = useSession()?.user.id
  const key = `roadmap:v1:${uid}`
  const [md, setMd] = useState(() => localStorage.getItem(key) ?? '')
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState<{ id: number; text: string } | null>(null)
  const [now] = useState(() => Date.now())
  const events = useQuery({ queryKey: ['events'], queryFn: () => getFeed<GameEvent>('events'), staleTime: 15 * 60_000 })

  // The account copy wins over this device's cache.
  useEffect(() => {
    supabase?.from('roadmaps').select('body').eq('user_id', uid!).maybeSingle().then(({ data, error }) => {
      if (error) return setError("Your goals are saved on this device only for now. They won't show on your other devices.")
      if (data) { setMd(data.body); localStorage.setItem(key, data.body) }
    })
  }, [uid, key])

  const save = async (body: string) => {
    setMd(body)
    localStorage.setItem(key, body)
    const res = await supabase?.from('roadmaps').upsert({ user_id: uid, body, updated_at: new Date().toISOString() })
    setError(res?.error ? "Couldn't save to your account. It's kept on this device." : '')
  }

  const open = async (file?: File) => {
    if (!file) return
    const text = (await file.text()).trim()
    if (!text || text.length > 100000) return setError('That file is empty or too big.')
    save(text)
    setDraft(null)
  }

  const coming = wanted(md, raidBosses(events.data ?? [], now))
  const inline = (b: Block, i: number) => {
    if (b.kind === 'heading') return <h3 key={i} className="mb-1 mt-3 text-sm font-bold">{b.text}</h3>
    if (b.kind === 'text') return <p key={i} className="py-1 text-sm text-dex-text/70">{b.text}</p>
    if (b.kind === 'table')
      return (
        <div key={i} className="my-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr>{b.rows[0].map((c, j) => <th key={j} className="p-1.5 text-dex-text/50">{c}</th>)}</tr></thead>
            <tbody>{b.rows.slice(1).map((r, j) => (
              <tr key={j} className="border-t border-dex-text/10">{r.map((c, k) => <td key={k} className="p-1.5 align-top">{c}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      )
    if (b.checked === null) return <p key={i} className="py-0.5 pl-3 text-sm">• {b.text}</p>
    return (
      <label key={i} className="flex cursor-pointer items-start gap-2 py-1.5 text-sm">
        <input type="checkbox" checked={b.checked} onChange={() => { save(toggleLine(md, b.line)); if (!b.checked) setDone({ id: Date.now(), text: b.text }) }}
          className="mt-0.5 h-4 w-4 shrink-0 accent-dex-red" />
        <span className={b.checked ? 'text-dex-text/40 line-through' : ''}>{b.text}</span>
      </label>
    )
  }

  return (
    <div className={embedded ? '' : 'mx-auto max-w-2xl p-4'}>
      {!embedded && <PageHeader title="My roadmap" />}
      {draft === null && !!md && (
        <div className="mb-3 flex justify-end"><button onClick={() => setDraft(md)} className="text-sm font-semibold text-dex-lens">Edit roadmap</button></div>
      )}
      {done && (
        <SwipeToast
          key={done.id} title="Goal completed!" icon={<span aria-hidden>🎉</span>} description={done.text}
          background="#1a1f36" color="#e8ecff" fuseColor="#4ade80" duration={4000} onClose={() => setDone(null)}
        />
      )}
      {error && <p role="status" className="mb-3 text-xs text-amber-600">{error}</p>}

      {draft !== null || !md ? (
        <form className={card} onSubmit={(e) => { e.preventDefault(); save((draft ?? '').trim()); setDraft(null) }}>
          <h2 className="mb-1 text-lg font-bold">Add your goals</h2>
          <p className="mb-3 text-sm text-dex-text/70">
            Your wishlist, raid teams and to-do list in one place. Your raid teams also show up in Teams &amp; goals.
          </p>
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); open(e.dataTransfer.files[0]) }}
            className="mb-3 block cursor-pointer rounded-xl border-2 border-dashed border-dex-text/20 p-6 text-center focus-within:border-dex-lens hover:border-dex-lens">
            <span className="block text-sm font-bold">Drop your goals file here</span>
            <span className="block text-xs text-dex-text/50">or tap to choose a .md or .txt file</span>
            <input type="file" accept=".md,.txt,text/*" className="sr-only"
              onChange={(e) => { open(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <p className="mb-2 text-center text-xs text-dex-text/50">or paste them below</p>
          <textarea value={draft ?? ''} onChange={(e) => setDraft(e.target.value)} rows={8} maxLength={100000}
            aria-label="Your goals" placeholder="Paste your goals here…"
            className="w-full rounded-lg bg-dex-dark p-3 text-sm outline-none focus:ring-2 focus:ring-dex-lens" />
          {!draft && (
            <button type="button" onClick={() => setDraft(EXAMPLE)} className="mt-1 text-sm text-dex-lens">
              Not sure what to write? Start from an example
            </button>
          )}
          <div className="mt-2 flex gap-2">
            <button disabled={!draft?.trim()} className="flex-1 rounded-lg bg-dex-red py-2 font-bold disabled:opacity-40">Save my goals</button>
            {!!md && <button type="button" onClick={() => setDraft(null)} className="rounded-lg bg-dex-dark px-4">Cancel</button>}
          </div>
        </form>
      ) : (
        <>
          <Link to="/teams" className="mb-3 block rounded-xl bg-dex-panel py-2.5 text-center text-sm font-bold text-dex-lens ring-1 ring-dex-text/10 hover:ring-dex-text/25">See my raid teams →</Link>
          {!!coming.length && (
            <section className="mb-3 rounded-2xl bg-dex-panel p-4 ring-2 ring-dex-lens/60">
              <h2 className="mb-2 text-sm font-bold text-dex-lens">On your list, in raids</h2>
              <ul className="space-y-2">
                {coming.map((b) => (
                  <li key={`${b.name}|${b.from}`} className="flex items-center gap-3">
                    <img src={b.image} alt="" loading="lazy" className="h-10 w-10 object-contain" />
                    <span className="flex-1 text-sm font-bold">{b.name}</span>
                    <span className="text-xs text-dex-lens">{b.from <= now ? `now, until ${day(b.to)}` : `${day(b.from)} – ${day(b.to)}`}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {parseRoadmap(md).map((s, i) => {
            const boxes = s.blocks.flatMap((b) => (b.kind === 'item' && b.checked !== null ? [b.checked] : []))
            const finished = !!boxes.length && boxes.every(Boolean)
            return (
              <details key={i} open={i < 2} className={card}>
                <summary className="cursor-pointer font-bold">
                  {s.title || 'Overview'}
                  {!!boxes.length && (
                    <span className={`ml-2 text-xs ${finished ? 'text-green-600' : 'text-dex-lens'}`}>
                      {finished ? '✓ Goal completed' : `${boxes.filter(Boolean).length}/${boxes.length}`}
                    </span>
                  )}
                </summary>
                <div className="mt-2">{s.blocks.map(inline)}</div>
              </details>
            )
          })}
        </>
      )}
    </div>
  )
}
