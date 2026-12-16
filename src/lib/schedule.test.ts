import { expect, test } from 'vitest'
import type { GameEvent } from './feed'
import { rotations } from './schedule'

test('groups by dates, drops finished and undated events', () => {
  const e = (eventID: string, start: string | null, end: string | null) =>
    ({ eventID, start, end, eventType: 'raid-battles' }) as GameEvent
  const out = rotations(
    [e('later', '2026-12-23T06:00', '2026-12-29T22:00'), e('a', '2026-12-16T06:00', '2026-12-22T22:00'),
     e('b', '2026-12-16T06:00', '2026-12-22T22:00'), e('old', '2026-12-01T06:00', '2026-12-08T22:00'), e('undated', null, null)],
    'raid-battles', +new Date('2026-12-16T12:00'))
  expect(out.map((r) => r.events.map((x) => x.eventID))).toEqual([['a', 'b'], ['later']])
})
