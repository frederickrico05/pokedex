import { expect, test } from 'vitest'
import { formFor, gameSearch, raidGoals, slots } from './goals'

const md = `## Progress
| Type | Status | Main targets |
|---|---|---|
| Dragon | ✅ Complete | Future Rayquaza upgrade |
| Ground | 🟡 Pending | Landorus, Groudon |
| Steel | 🟡 Pending | Shadow Dialga |
| Ice | 🟡 4/6 | White Kyurem |
## Rosters
### Dragon — 6/6
- Latias (100% IV) — Dragon Breath + Outrage
- Salamence ×2 — Dragon Tail + Draco Meteor`

test('reads type progress, rosters and targets', () => {
  const [dragon, ground, steel, ice] = raidGoals(md)
  expect(dragon.roster.map((m) => [m.form.name, m.count])).toEqual([['Latias', 1], ['Salamence', 2]])
  expect([dragon.count, ground.count, ice.count]).toEqual([6, 0, 4])
  expect(ground.targets.map((f) => f.id)).toEqual(['landorus_therian', 'groudon'])
  expect(steel.targets[0].id).toBe('dialga_shadow')
  expect(ice.targets[0].id).toBe('kyurem_white')
})

test('builds team slots and the in-game search', () => {
  const [dragon] = raidGoals(md)
  expect(slots(dragon.roster)).toEqual(['latias', 'salamence', 'salamence'])
  expect(gameSearch([formFor('Shadow Dialga', 'steel')!, formFor('Latias', 'dragon')!, formFor('Latias', 'dragon')!])).toBe('Dialga,Latias')
})
