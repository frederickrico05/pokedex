import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const KEY = 'collection:v1'
export type Flags = { caught?: boolean; shiny?: boolean }
type Data = Record<number, Flags>

const row = (userId: string, id: number, f: Flags) => ({
  user_id: userId, dex_id: id, caught: !!f.caught, shiny: !!f.shiny,
  updated_at: new Date().toISOString(),
})
const report = ({ error }: { error: unknown }) => error && console.error('sync failed', error)

// Local-first; when logged in, merges with the cloud once and mirrors each toggle.
export function useCollection(userId?: string) {
  // One cache per account, so one trainer's catches never merge into another's.
  const key = userId ? `${KEY}:${userId}` : KEY
  const [data, setData] = useState<Data>(() => JSON.parse(localStorage.getItem(key) ?? '{}'))
  useEffect(() => localStorage.setItem(key, JSON.stringify(data)), [key, data])

  useEffect(() => {
    if (!supabase || !userId) return
    supabase.from('collection').select('dex_id,caught,shiny').then(({ data: rows, error }) => {
      if (error || !rows) return report({ error })
      // ponytail: union merge (true wins). Un-catching on one device can be undone by another; add per-row timestamps if that bites.
      const merged: Data = JSON.parse(localStorage.getItem(key) ?? '{}')
      for (const r of rows)
        merged[r.dex_id] = { caught: merged[r.dex_id]?.caught || r.caught, shiny: merged[r.dex_id]?.shiny || r.shiny }
      setData(merged)
      supabase!.from('collection')
        .upsert(Object.entries(merged).map(([id, f]) => row(userId, +id, f)))
        .then(report)
    })
  }, [userId, key])

  const toggle = (id: number, flag: keyof Flags) => {
    const next = { ...data[id], [flag]: !data[id]?.[flag] }
    setData((d) => ({ ...d, [id]: next }))
    if (supabase && userId) supabase.from('collection').upsert(row(userId, id, next)).then(report)
  }
  const markCaught = (ids: number[]) => {
    setData((d) => ({ ...d, ...Object.fromEntries(ids.map((id) => [id, { ...d[id], caught: true }])) }))
    if (supabase && userId)
      supabase.from('collection').upsert(ids.map((id) => row(userId, id, { ...data[id], caught: true }))).then(report)
  }
  return { data, toggle, markCaught }
}
