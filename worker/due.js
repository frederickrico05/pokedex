const TYPES = ['raid-battles', 'raid-hour', 'raid-day', 'community-day']

// Feed times without "Z" mean the player's own wall clock, so compare them in the subscriber's time zone.
const wallClock = (ms, timeZone) =>
  Date.parse(new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short', timeStyle: 'medium' }).format(ms).replace(' ', 'T') + 'Z')

/** True if something starts 30–60 minutes from now: with a run every 30 minutes, each event matches exactly once. */
export function due(events, now, timeZone) {
  const local = wallClock(now, timeZone)
  return events.some((e) => {
    if (!TYPES.includes(e.eventType) || !e.start) return false
    const global = e.start.endsWith('Z')
    const ahead = Date.parse(global ? e.start : `${e.start}Z`) - (global ? now : local)
    return ahead > 30 * 60_000 && ahead <= 60 * 60_000
  })
}
