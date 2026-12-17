import { attack, forms, type Form } from './go'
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
