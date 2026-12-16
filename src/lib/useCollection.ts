import { useEffect, useState } from 'react'

const KEY = 'collection:v1'
export type Flags = { caught?: boolean; shiny?: boolean }

// Local-first. Supabase sync comes in Phase 4.
export function useCollection() {
  const [data, setData] = useState<Record<number, Flags>>(() =>
    JSON.parse(localStorage.getItem(KEY) ?? '{}'),
  )
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(data)), [data])
  const toggle = (id: number, flag: keyof Flags) =>
    setData((d) => ({ ...d, [id]: { ...d[id], [flag]: !d[id]?.[flag] } }))
  return { data, toggle }
}
