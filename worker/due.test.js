import { expect, test } from 'vitest'
import { due } from './due.js'

const events = [{ eventType: 'raid-hour', start: '2026-12-16T18:00:00.000' }]
const runs = (tz) => Array.from({ length: 48 }, (_, i) => Date.UTC(2026, 11, 16) + i * 30 * 60_000).filter((t) => due(events, t, tz))

test('each event is due exactly once, an hour ahead in local time', () => {
  expect(runs('Asia/Bangkok')).toEqual([Date.UTC(2026, 11, 16, 10, 0)]) // 17:00 at UTC+7
  expect(runs('Asia/Kolkata')).toHaveLength(1)
})
test('other event types are ignored', () => {
  expect(due([{ eventType: 'season', start: '2026-12-16T18:00:00.000' }], Date.UTC(2026, 11, 16, 17), 'UTC')).toBe(false)
})

test('only browser push services are accepted', async () => {
  const { pushHost } = await import('./index.js')
  expect(pushHost('https://fcm.googleapis.com/fcm/send/abc')).toBe(true)
  expect(pushHost('https://evil.com/?x=fcm.googleapis.com')).toBe(false)
  expect(pushHost('https://fcm.googleapis.com.evil.com/')).toBe(false)
})
