import { expect, test } from 'vitest'
import { attack, bestRank, byId, byType, combos, evolution, findForm, isMega, multiplier, myTeam, pvp, topCounters } from './go'

test('boss names resolve to the right form', () => {
  expect(findForm('Mega Skarmory')?.id).toBe('skarmory_mega')
  expect(findForm('Tornadus (Therian)')?.id).toBe('tornadus_therian')
  expect(findForm('Shadow Dialga')?.types).toEqual(['steel', 'dragon'])
  expect(findForm('Not A Mon')).toBeUndefined()
})
test('counters are super effective, distinct species, at most one Mega', () => {
  const top = topCounters(['fire', 'flying'])
  expect(top).toHaveLength(6)
  expect(new Set(top.map((a) => a.form.dex)).size).toBe(6)
  expect(top.filter((a) => isMega(a.form)).length).toBeLessThanOrEqual(1)
  expect(attack(top[0].form, ['fire', 'flying'])!.score).toBeGreaterThan(attack(top[0].form)!.score)
})
test('type ranking, evolution and PvP data are usable', () => {
  const best = byType('dragon')[0]
  expect(bestRank(best.form).rank).toBeGreaterThan(0)
  expect(evolution[5]).toEqual({ from: 4, to: [6] })
  for (const league of ['1500', '2500', '10000']) for (const r of pvp[league]) expect(byId.has(r.id)).toBe(true)
})
test('own team ranks by CP × effectiveness and skips neutral picks', () => {
  const mons = [{ dex: 25, cp: 900 }, { dex: 130, cp: 2000 }, { dex: 1, cp: 4000 }]
  expect(myTeam(mons, ['fire']).map((m) => m.dex)).toEqual([130])
  expect(multiplier(['water'], ['fire'])).toBeCloseTo(1.6)
})

test('lists every combo, strongest first', () => {
  const f = byId.get('charizard')!
  const all = combos(f)
  expect(all.length).toBe(f.fast.length * f.charged.length)
  expect(all[0]).toEqual(attack(f))
  expect(all.every((a, i) => !i || a.score <= all[i - 1].score)).toBe(true)
})
