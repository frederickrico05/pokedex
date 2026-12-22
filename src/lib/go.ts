import bundled from '../data/go.json'
import { newest } from './fresh'
import { getMatchups } from './matchups'

const data = newest(bundled)
export const dataDate = data.at

export type Form = (typeof data.mons)[number]
type Move = [type: string, power: number, energy: number, seconds: number]
const moves = data.moves as unknown as Record<string, Move>

export const forms: Form[] = data.mons
export const evolution = data.evo as Record<string, { from: number | null; to: number[] }>
export const pvp = data.pvp as Record<string, { id: string; score: number; moves: string[] }[]>
export const byId = new Map(forms.map((f) => [f.id, f]))

export const moveName = (id: string) =>
  id.toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')

// "Mega Skarmory" and "Skarmory (Mega)" are the same boss, so compare the set of words.
const key = (name: string) => name.toLowerCase().match(/[a-z0-9]+/g)?.sort().join(' ') ?? ''
const byName = new Map(forms.map((f) => [key(f.name), f]))

/** The form for a raid boss name; shadow bosses share the normal form's types. */
export const findForm = (name: string) => byName.get(key(name)) ?? byName.get(key(name.replace(/shadow|\(.*\)/gi, '')))

export const isMega = (f: Form) => /_(mega|primal)/.test(f.id)
const isShadow = (f: Form) => f.id.endsWith('_shadow')

export type Attack = { form: Form; fast: string; charged: string; score: number }

export const moveType = (id: string) => moves[id][0]

/**
 * Every fast + charged pair of a form against these defending types (none = neutral), strongest first.
 * ponytail: cycle DPS × bulk^¼ with level-40 perfect IVs and a generic boss Defense; no dodging, weather or lag.
 */
export function combos(f: Form, against: string[] = [], only?: string): Attack[] {
  const vs = getMatchups(against)
  const atk = (f.atk + 15) * 0.79 * (isShadow(f) ? 1.2 : 1)
  const def = (f.def + 15) * 0.79 * (isShadow(f) ? 0.833 : 1)
  const hit = ([type, power]: Move) =>
    Math.floor((0.5 * power * atk) / 180 * (f.types.includes(type) ? 1.2 : 1) * (vs[type] ?? 1)) + 1
  const out: Attack[] = []
  for (const fast of f.fast)
    for (const charged of f.charged) {
      const q = moves[fast], c = moves[charged]
      if (only && (q[0] !== only || c[0] !== only)) continue
      if (q[2] <= 0) continue
      const n = Math.abs(c[2]) / q[2]
      const dps = (n * hit(q) + hit(c)) / (n * q[3] + c[3])
      out.push({ form: f, fast, charged, score: dps * Math.sqrt(Math.sqrt(def * (f.hp + 15) * 0.79)) })
    }
  return out.sort((a, b) => b.score - a.score)
}

export const attack = (f: Form, against: string[] = [], only?: string): Attack | null =>
  combos(f, against, only)[0] ?? null

const rank = (list: (Attack | null)[]) =>
  list.filter((a): a is Attack => !!a).sort((a, b) => b.score - a.score)

/** Six strongest counters: one form per species and one Mega at most, as in a real lobby. */
export function topCounters(boss: string[], n = 6, allow: (f: Form) => boolean = () => true): Attack[] {
  const team: Attack[] = []
  for (const a of rank(forms.filter(allow).map((f) => attack(f, boss)))) {
    if (team.some((t) => t.form.dex === a.form.dex || (isMega(t.form) && isMega(a.form)))) continue
    team.push(a)
    if (team.length === n) break
  }
  return team
}

const typeCache = new Map<string, Attack[]>()
/** Strongest attackers using moves of one type. */
export function byType(type: string): Attack[] {
  if (!typeCache.has(type)) typeCache.set(type, rank(forms.map((f) => attack(f, [], type))))
  return typeCache.get(type)!
}

/** A form's best rank (1 = strongest) among attackers of its own types. */
export const bestRank = (f: Form) =>
  f.types
    .map((type) => ({ type, rank: byType(type).findIndex((a) => a.form.id === f.id) + 1 }))
    .filter((r) => r.rank > 0)
    .sort((a, b) => a.rank - b.rank)[0]

export const multiplier = (types: string[], against: string[]) =>
  Math.max(...types.map((t) => getMatchups(against)[t] ?? 1))

/** The trainer's own best six: CP × effectiveness, super-effective ones only. */
export const myTeam = <T extends { dex: number; cp: number }>(mons: T[], boss: string[]) =>
  mons
    .flatMap((m) => {
      const f = forms.find((x) => x.dex === m.dex)
      const e = f ? multiplier(f.types, boss) : 1
      return e > 1 ? [{ m, score: m.cp * e }] : []
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.m)
