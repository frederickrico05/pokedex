import { attack, evolution, forms, isMega, topCounters, type Attack, type Form } from './go'

// 'upgrade' = the species is yours, but the counter is its Mega or Shadow form.
export type Status = 'have' | 'upgrade' | 'need'
export type Pick = Attack & { status: Status }
export type Boss = { name: string; image: string; from: number; to: number; form: Form }

const special = (f: Form) => isMega(f) || f.id.endsWith('_shadow')

export const status = (f: Form, owned: Set<number>): Status =>
  !owned.has(f.dex) ? 'need' : special(f) ? 'upgrade' : 'have'

/** The best six you can field today from species you own (normal forms only). */
export function ownedTeam(owned: Set<number>, boss: string[], only?: string): Attack[] {
  const best = new Map<number, Attack>()
  for (const f of forms) {
    if (!owned.has(f.dex) || special(f)) continue
    const a = attack(f, boss, only)
    // Against a boss, keep only attackers whose moves actually gain against it.
    if (a && (only || a.score > attack(f)!.score) && a.score > (best.get(f.dex)?.score ?? 0)) best.set(f.dex, a)
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 6)
}

export type Goal = Pick & { bosses: string[]; first: number }

/** Recommended counters for every boss, and the missing ones ordered by how many bosses they help with. */
export function plan(bosses: Boss[], owned: Set<number>) {
  const entries = bosses.map((boss) => ({
    // Shadows only come from rotating Rocket line-ups, so a plan you can act on leaves them out.
    boss, picks: topCounters(boss.form.types, 6, (f) => !f.id.endsWith('_shadow')).map((a): Pick => ({ ...a, status: status(a.form, owned) })),
  }))
  const goals = new Map<string, Goal>()
  for (const { boss, picks } of entries)
    for (const p of picks) {
      if (p.status === 'have') continue
      const g = goals.get(p.form.id) ?? { ...p, bosses: [], first: boss.from }
      if (!g.bosses.includes(boss.name)) g.bosses.push(boss.name)
      g.first = Math.min(g.first, boss.from)
      goals.set(p.form.id, g)
    }
  return { entries, grind: [...goals.values()].sort((a, b) => b.bosses.length - a.bosses.length || a.first - b.first) }
}

/** The most direct way to get a counter. `raid` is its own announced raid, if it has one. */
export function howToGet(f: Form, raid: Boss | undefined, name: (dex: number) => string): string {
  if (isMega(f)) return 'Mega Evolve it (needs Mega Energy)'
  if (f.id.endsWith('_shadow')) return 'Shadow form: Team GO Rocket or Shadow raids'
  if (raid) return 'raid'
  const from = evolution[f.dex]?.from
  return from ? `Evolve ${name(from)}` : 'Catch, hatch, research or trade'
}
