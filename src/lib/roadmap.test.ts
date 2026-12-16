import { expect, test } from 'vitest'
import { parseRoadmap, toggleLine, wanted } from './roadmap'

const md = `# Title
## Goals
| Type | Status |
|---|---|
| Dragon | **Done** |
- [ ] Landorus (Therian) x2
- [x] Kyogre
- [ ] Mega Latias
- plain line`

test('reads tables and checkboxes', () => {
  const [s] = parseRoadmap(md)
  expect(s.title).toBe('Goals')
  expect(s.blocks[0]).toEqual({ kind: 'table', rows: [['Type', 'Status'], ['Dragon', 'Done']] })
  expect(s.blocks.slice(1).map((b) => b.kind === 'item' && b.checked)).toEqual([false, true, false, null])
})
test('ticking changes only that line', () => {
  expect(toggleLine(md, 5).split('\n')[5]).toBe('- [x] Landorus (Therian) x2')
  expect(toggleLine(toggleLine(md, 5), 5)).toBe(md)
})
test('matches open goals to raid bosses', () => {
  const names = ['Landorus (Therian)', 'Kyogre', 'Latias', 'Mega Latias', 'Lugia']
  expect(wanted(md, names.map((name) => ({ name }))).map((b) => b.name)).toEqual(['Landorus (Therian)', 'Mega Latias'])
})
