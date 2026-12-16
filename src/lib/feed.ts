// LeekDuck data via ScrapedDuck (free with credit, no paywall or ads).
const BASE = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data'

export type Raid = {
  name: string; tier: string; canBeShiny: boolean; image: string
  types: { name: string }[]
  combatPower: { normal: { min: number; max: number }; boosted: { min: number; max: number } }
  boostedWeather: { name: string }[]
}
export type GameEvent = {
  eventID: string; name: string; heading: string; eventType: string
  link: string; image: string; start: string | null; end: string | null
  extraData?: { raidbattles?: { bosses: { name: string; image: string; canBeShiny: boolean }[] } }
}

export async function getFeed<T>(file: 'raids' | 'events'): Promise<T[]> {
  const res = await fetch(`${BASE}/${file}.min.json`)
  const body: unknown = res.ok ? await res.json() : null
  if (!Array.isArray(body)) throw new Error(`${file} feed unavailable`)
  return body as T[]
}
