// Game data (stats, moves, PvP ranks) refreshes daily in the repo; web and APK pick it up without a new release.
const KEY = 'go-data:v1'
const URL = 'https://raw.githubusercontent.com/frederickrico05/pokedex/main/src/data/go.json'

type Stamped = { at: number; mons: unknown[] }

/** The downloaded copy when it is newer than the one this build shipped with. */
export function newest<T extends Stamped>(bundled: T): T {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as T | null
    return saved && saved.at > bundled.at ? saved : bundled
  } catch {
    return bundled // no storage, or a broken copy
  }
}

/** Downloads in the background; it takes effect the next time the app opens. */
export async function refresh() {
  try {
    const text = await (await fetch(URL, { cache: 'no-cache' })).text()
    const d = JSON.parse(text)
    if (d.at && d.mons?.length > 1000 && d.moves && d.evo && d.pvp) localStorage.setItem(KEY, text)
  } catch { /* offline: keep what we have */ }
}
