import { expect, test } from 'vitest'
import { getMatchups } from './matchups'

test('Gyarados (water/flying) takes 2.56x from electric', () => {
  expect(getMatchups(['water', 'flying']).electric).toBeCloseTo(2.56)
})
test('ground is a double resist (0.39x) vs electric-immune flyers', () => {
  expect(getMatchups(['flying']).ground).toBeCloseTo(0.390625)
})
test('mono type neutral', () => {
  expect(getMatchups(['normal']).water).toBe(1)
})
