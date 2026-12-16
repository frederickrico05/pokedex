import pokemon from '../data/pokemon.json'
import { getMatchups } from './matchups'

type Species = (typeof pokemon)[number]

// ponytail: ignores moves (needs game master data). Attack × STAB effectiveness × a little bulk.
const power = (p: Species) => {
  const { attack, hp, defense, speed } = p.stats as Record<string, number>
  const spa = (p.stats as Record<string, number>)['special-attack']
  const atk = (Math.max(attack, spa) * 7 + Math.min(attack, spa)) / 8 * (1 + (speed - 75) / 500)
  return atk * Math.sqrt(Math.sqrt(hp * defense))
}

// ponytail: hand list of species not in Pokémon GO (paradox forms, Koraidon, Miraidon). Trim as they're released.
const released = pokemon.filter(({ id }) => !((id >= 984 && id <= 995) || (id >= 1005 && id <= 1010) || (id >= 1020 && id <= 1023)))

/** Best multiplier this attacker's own types get against the boss. */
export const edge = (attacker: string[], boss: string[]) => {
  const vs = getMatchups(boss)
  return Math.max(...attacker.map((t) => vs[t] ?? 1))
}

export const topCounters = (boss: string[], n = 6) =>
  released
    .filter((p) => edge(p.types, boss) > 1)
    .map((p) => ({ p, score: power(p) * edge(p.types, boss) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.p)

/** The trainer's own best six: CP × effectiveness, super-effective ones only. */
export const myTeam = <T extends { dex: number; cp: number }>(mons: T[], boss: string[]) =>
  mons
    .flatMap((m) => {
      const p = pokemon[m.dex - 1]
      const e = p ? edge(p.types, boss) : 1
      return e > 1 ? [{ m, score: m.cp * e }] : []
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.m)

/** Strongest species of a type, by the same estimate. */
export const byType = (type: string) =>
  released.filter((p) => p.types.includes(type)).sort((a, b) => power(b) - power(a))

/** A species' best rank (1 = strongest) among its own types. */
export const bestRank = (p: Species) =>
  p.types
    .map((type) => ({ type, rank: byType(type).findIndex((x) => x.id === p.id) + 1 }))
    .sort((a, b) => a.rank - b.rank)[0]
