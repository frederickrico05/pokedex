import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useSession } from './lib/auth'
import { getFeed, type GameEvent } from './lib/feed'
import { parseRoadmap, toggleLine, wanted, type Block } from './lib/roadmap'
import { raidBosses } from './lib/schedule'
import { supabase } from './lib/supabase'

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

export default function Roadmap() {
  const uid = useSession()?.user.id
  const key = `roadmap:v1:${uid}`
  const [md, setMd] = useState(() => localStorage.getItem(key) ?? '')
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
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
    if (b.kind === 'text') return <p key={i} className="py-1 text-sm text-white/70">{b.text}</p>
    if (b.kind === 'table')
      return (
        <div key={i} className="my-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr>{b.rows[0].map((c, j) => <th key={j} className="p-1.5 text-white/50">{c}</th>)}</tr></thead>
            <tbody>{b.rows.slice(1).map((r, j) => (
              <tr key={j} className="border-t border-white/10">{r.map((c, k) => <td key={k} className="p-1.5 align-top">{c}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      )
    if (b.checked === null) return <p key={i} className="py-0.5 pl-3 text-sm">• {b.text}</p>
    return (
      <label key={i} className="flex cursor-pointer items-start gap-2 py-1.5 text-sm">
        <input type="checkbox" checked={b.checked} onChange={() => save(toggleLine(md, b.line))}
          className="mt-0.5 h-4 w-4 shrink-0 accent-dex-red" />
        <span className={b.checked ? 'text-white/40 line-through' : ''}>{b.text}</span>
      </label>
    )
  }

  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-4 flex items-center justify-between gap-3 border-b-4 border-dex-red pb-3">
        <h1 className="font-display text-sm">MY ROADMAP</h1>
        {draft === null && !!md && <button onClick={() => setDraft(md)} className="text-sm text-dex-lens">Edit</button>}
      </header>
      {error && <p role="status" className="mb-3 text-xs text-yellow-300">{error}</p>}

      {draft !== null || !md ? (
        <form className={card} onSubmit={(e) => { e.preventDefault(); save((draft ?? '').trim()); setDraft(null) }}>
          <h2 className="mb-1 text-lg font-bold">Add your goals</h2>
          <p className="mb-3 text-sm text-white/70">
            Your wishlist, raid teams and to-do list in one place. Your raid teams also show up in Teams &amp; goals.
          </p>
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); open(e.dataTransfer.files[0]) }}
            className="mb-3 block cursor-pointer rounded-xl border-2 border-dashed border-white/20 p-6 text-center focus-within:border-dex-lens hover:border-dex-lens">
            <span className="block text-sm font-bold">Drop your goals file here</span>
            <span className="block text-xs text-white/50">or tap to choose a .md or .txt file</span>
            <input type="file" accept=".md,.txt,text/*" className="sr-only"
              onChange={(e) => { open(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <p className="mb-2 text-center text-xs text-white/50">or paste them below</p>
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
          <Link to="/teams" className="mb-3 block rounded-xl bg-dex-red py-2 text-center font-bold">See my raid teams</Link>
          {!!coming.length && (
            <section className="mb-3 rounded-2xl border-4 border-dex-lens bg-dex-panel p-4">
              <h2 className="mb-2 font-display text-[10px] text-dex-lens">ON YOUR LIST, IN RAIDS</h2>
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
            return (
              <details key={i} open={i < 2} className={card}>
                <summary className="cursor-pointer font-bold">
                  {s.title || 'Overview'}
                  {!!boxes.length && <span className="ml-2 text-xs text-dex-lens">{boxes.filter(Boolean).length}/{boxes.length}</span>}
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
