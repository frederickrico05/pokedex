import { expect, test } from 'vitest'
import { cp } from './cp'

test('matches Mewtwo’s known raid and max CP', () => {
  const mewtwo = { atk: 300, def: 182, hp: 214 }
  expect(cp(mewtwo, 20, 15)).toBe(2387)
  expect(cp(mewtwo, 25, 15)).toBe(2984)
  expect(cp(mewtwo, 20, 10)).toBe(2294)
  expect(cp(mewtwo, 50, 15)).toBe(4724)
})
