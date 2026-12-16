import { expect, test } from 'vitest'
import { edge, myTeam, topCounters } from './counters'

test('every suggested counter is super effective', () => {
  const boss = ['fire', 'steel']
  const top = topCounters(boss)
  expect(top).toHaveLength(6)
  for (const p of top) expect(edge(p.types, boss)).toBeGreaterThan(1)
})
test('own team ranks by CP × effectiveness and skips neutral picks', () => {
  const mons = [{ dex: 25, cp: 900 }, { dex: 130, cp: 2000 }, { dex: 1, cp: 4000 }] // Pikachu, Gyarados, Bulbasaur
  expect(myTeam(mons, ['fire']).map((m) => m.dex)).toEqual([130]) // only water beats fire here
})
