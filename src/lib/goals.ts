import { attack, byType, forms, isMega, pvp, type Form } from './go'
import { getMatchups } from './matchups'
import { parseRoadmap } from './roadmap'
import { TYPES } from './types'

export type Member = { form: Form; count: number; note: string }
export type TypeGoal = { type: string; count: number; roster: Member[]; targets: Form[] }

const words = (s: string): string[] => s.toLowerCase().match(/[a-z]+/g) ?? []
const species = (f: Form) => words(f.name.replace(/\(.*?\)/g, '')).filter((w) => w !== 'mega' && w !== 'primal')

/** The form a written name means: "Shadow Dialga", "White Kyurem", or the best one of that type for plain "Landorus". */
export function formFor(text: string, type: string): Form | undefined {
  const said = words(text)
  const own = forms.filter((f) => species(f).every((w) => said.includes(w)))
  // Words in a form's name besides the species: shadow, mega, therian, dawn wings...
  const extra = (f: Form) => words(f.name).filter((w) => !said.includes(w))
  const fits = (f: Form) => words(f.name).filter((w) => said.includes(w)).length
  const allowed = own.filter((f) => !extra(f).some((w) => w === 'shadow' || w === 'mega' || w === 'primal'))
  const most = Math.max(...allowed.map(fits))
  const score = (f: Form) => attack(f, [], type)?.score ?? 0
  return allowed.filter((f) => fits(f) === most).sort((a, b) => score(b) - score(a))[0]
}

/** The raid part of a roadmap: the "Type | Status | Main targets" table plus the "### Dragon — 6/6" rosters. */
export function raidGoals(md: string): TypeGoal[] {
  const blocks = parseRoadmap(md).flatMap((s) => s.blocks)
  const rosters = new Map<string, Member[]>()
  let current = ''
  for (const b of blocks) {
    if (b.kind === 'heading') current = words(b.text)[0] ?? ''
    else if (b.kind === 'item' && b.checked === null && (TYPES as readonly string[]).includes(current)) {
      const [who, note = ''] = b.text.split(' — ')
      const form = formFor(who, current)
      if (form) rosters.set(current, [...(rosters.get(current) ?? []), { form, note, count: +(who.match(/×\s*(\d+)/)?.[1] ?? 1) }])
    }
  }
  return blocks.flatMap((b) => (b.kind === 'table' ? b.rows : [])).flatMap(([name, state = '', wants = '']) => {
    const type = name.toLowerCase()
    if (!(TYPES as readonly string[]).includes(type)) return []
    const roster = rosters.get(type) ?? []
    const stated = /complete|covered/i.test(state) ? 6 : +(state.match(/(\d)\s*\/\s*6/)?.[1] ?? 0)
    const count = Math.min(6, Math.max(stated, roster.reduce((n, m) => n + m.count, 0)))
    const targets = wants.split(',').flatMap((t) => formFor(t, type) ?? [])
    return [{ type, count, roster, targets }]
  })
}

/** A roster as six slots: "Salamence ×2" takes two. */
export const slots = (roster: Member[]) =>
  roster.flatMap((m) => Array<string>(m.count).fill(m.form.id)).slice(0, 6)

/** What to paste into Pokémon GO's search box to show a team's species. */
export const gameSearch = (team: Form[]) =>
  [...new Set(team.map((f) => f.name.replace(/\s*\(.*?\)/g, '').replace(/^(Mega|Primal) | [XY]$/g, '')))].join(',')

export const gradeOf = (score: number) => (score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D')

/**
 * How strong six slots are as raid attackers of one type, 0-100.
 * 100 = as strong as the six best normal (not Mega or Shadow) species; an empty slot counts 0.
 * ponytail: species and best moves at level 40, not your own CP, IVs or moves.
 */
export function rate(team: Form[], type: string) {
  const normal = byType(type).filter((a) => !isMega(a.form) && !a.form.id.endsWith('_shadow'))
  const top = [...new Map(normal.map((a) => [a.form.dex, a] as const).reverse()).values()].sort((a, b) => b.score - a.score).slice(0, 6)
  const par = top.reduce((sum, a) => sum + a.score, 0) / top.length
  const parts = team.map((f) => Math.min(100, Math.round(((attack(f, [], type)?.score ?? 0) / par) * 100)))
  const score = Math.round(parts.reduce((a, b) => a + b, 0) / 6)
  const grade = gradeOf(score)
  const weakest = parts.length ? parts.indexOf(Math.min(...parts)) : -1
  return { score, grade, parts, weakest, best: top[0].form }
}

/** The Pokémon named in your roadmap's Great League table, as the starting battle team. */
export function pvpGoals(md: string): Form[] {
  const section = parseRoadmap(md).find((s) => /great league/i.test(s.title))
  const rows = section?.blocks.flatMap((b) => (b.kind === 'table' ? b.rows.slice(1) : [])) ?? []
  return rows.flatMap(([name]) => formFor(name, '') ?? []).slice(0, 3)
}

/** The ranked entry for a form in a league (PvPoke top 50), if it has one. */
export const pvpRank = (league: string, f: Form) => {
  const i = pvp[league].findIndex((r) => r.id === f.id)
  return i < 0 ? null : { rank: i + 1, ...pvp[league][i] }
}

/**
 * How a 3-Pokémon battle team compares with the league's three best, 0-100.
 * Pokémon outside the top 50 have no score, so they are left out rather than counted as zero.
 */
export function rateBattle(team: Form[], league: string) {
  const par = pvp[league].slice(0, 3).reduce((s, r) => s + r.score, 0) / 3
  const scores = team.flatMap((f) => pvpRank(league, f)?.score ?? [])
  if (!scores.length) return null
  const score = Math.min(100, Math.round((scores.reduce((a, b) => a + b, 0) / scores.length / par) * 100))
  return { score, grade: gradeOf(score), rated: scores.length }
}

/** Attack types that hit every member of the team super effectively. */
export const sharedWeaknesses = (team: Form[]) =>
  team.length < 2 ? [] : TYPES.filter((t) => team.every((f) => (getMatchups(f.types)[t] ?? 1) > 1))
