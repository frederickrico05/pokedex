import pokemon from '../data/pokemon.json'
import type { GameEvent } from './feed'

/** Base species for a boss name like "Mega Skarmory" or "Tornadus (Therian)". */
export function species(name: string) {
  const slug = name
    .replace(/^(Mega|Shadow|Primal) /, '')
    .replace(/ \(.*\)$| [XY]$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')
  return pokemon.find((p) => p.name === slug) ?? pokemon.find((p) => p.name.startsWith(`${slug}-`))
}

export const speciesTypes = (name: string): string[] => species(name)?.types ?? []

export type RaidBoss = { name: string; image: string; from: number; to: number }

/** Every current and announced raid boss, soonest first. */
export const raidBosses = (events: GameEvent[], now: number): RaidBoss[] =>
  rotations(events, 'raid-battles', now).flatMap((r) =>
    r.events.flatMap((e) =>
      (e.extraData?.raidbattles?.bosses ?? []).map((b) => ({
        name: e.name.startsWith('Shadow') ? `Shadow ${b.name}` : b.name, image: b.image, from: r.from, to: r.to,
      }))))

export type Rotation = { from: number; to: number; events: GameEvent[] }

/** Raid events that haven't ended, grouped by identical start and end, soonest first. */
export function rotations(events: GameEvent[], type: string, now: number): Rotation[] {
  const groups = new Map<string, Rotation>()
  for (const e of events) {
    if (e.eventType !== type || !e.start || !e.end || +new Date(e.end) <= now) continue
    const key = `${e.start}|${e.end}`
    const g = groups.get(key) ?? { from: +new Date(e.start), to: +new Date(e.end), events: [] }
    g.events.push(e)
    groups.set(key, g)
  }
  return [...groups.values()].sort((a, b) => a.from - b.from || a.to - b.to)
}
