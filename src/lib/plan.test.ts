import { expect, test } from 'vitest'
import { findForm } from './go'
import { howToGet, ownedTeam, plan, status, type Boss } from './plan'

const boss = (name: string, from: number): Boss => ({ name, image: '', from, to: from + 1, form: findForm(name)! })

test('owning a species does not mean owning its Mega or Shadow', () => {
  const owned = new Set([150])
  expect(status(findForm('Mewtwo')!, owned)).toBe('have')
  expect(status(findForm('Mega Mewtwo X')!, owned)).toBe('upgrade')
  expect(status(findForm('Kyogre')!, owned)).toBe('need')
})
test('your own team only holds species you own that hit the boss hard', () => {
  const team = ownedTeam(new Set([382, 25, 1]), ['fire']) // Kyogre, Pikachu, Bulbasaur
  expect(team[0].form.dex).toBe(382) // Pikachu may follow, through Surf
  expect(team.map((a) => a.form.dex)).not.toContain(1)
})
test('grind list puts counters that help the most bosses first, without ones you own', () => {
  const { entries, grind } = plan([boss('Heatran', 2), boss('Entei', 1)], new Set())
  expect(entries).toHaveLength(2)
  expect(grind[0].bosses.length).toBeGreaterThanOrEqual(grind[grind.length - 1].bosses.length)
  const owned = new Set([grind[0].form.dex])
  expect(plan([boss('Entei', 1)], owned).grind.every((g) => g.status !== 'have')).toBe(true)
})
test('says how to get a counter', () => {
  expect(howToGet(findForm('Charizard')!, undefined, () => 'charmeleon')).toBe('Evolve charmeleon')
})
