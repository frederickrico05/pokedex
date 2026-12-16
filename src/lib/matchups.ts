// Main-series type chart; GO multipliers applied in getMatchups.
// attacker → [super effective, not very effective, no effect]
const CHART: Record<string, [string, string, string]> = {
  normal: ['', 'rock steel', 'ghost'],
  fire: ['grass ice bug steel', 'fire water rock dragon', ''],
  water: ['fire ground rock', 'water grass dragon', ''],
  electric: ['water flying', 'electric grass dragon', 'ground'],
  grass: ['water ground rock', 'fire grass poison flying bug dragon steel', ''],
  ice: ['grass ground flying dragon', 'fire water ice steel', ''],
  fighting: ['normal ice rock dark steel', 'poison flying psychic bug fairy', 'ghost'],
  poison: ['grass fairy', 'poison ground rock ghost', 'steel'],
  ground: ['fire electric poison rock steel', 'grass bug', 'flying'],
  flying: ['grass fighting bug', 'electric rock steel', ''],
  psychic: ['fighting poison', 'psychic steel', 'dark'],
  bug: ['grass psychic dark', 'fire fighting poison flying ghost steel fairy', ''],
  rock: ['fire ice flying bug', 'fighting ground steel', ''],
  ghost: ['psychic ghost', 'dark', 'normal'],
  dragon: ['dragon', 'steel', 'fairy'],
  dark: ['psychic ghost', 'fighting dark fairy', ''],
  steel: ['ice rock fairy', 'fire water electric steel', ''],
  fairy: ['fighting dragon dark', 'fire poison steel', ''],
}

const SE = 1.6, NVE = 0.625, IMMUNE = 0.390625 // GO treats immunity as a double resist

export function multiplier(attack: string, defend: string) {
  const [se, nve, no] = CHART[attack].map((s) => s.split(' '))
  return se.includes(defend) ? SE : nve.includes(defend) ? NVE : no.includes(defend) ? IMMUNE : 1
}

/** Damage multiplier each attacking type deals to a Pokémon of the given types. */
export function getMatchups(defenderTypes: string[]) {
  return Object.fromEntries(
    Object.keys(CHART).map((a) => [a, defenderTypes.reduce((m, d) => m * multiplier(a, d), 1)]),
  ) as Record<string, number>
}

/** Group a type→multiplier record by multiplier (strongest first), skipping neutral. */
export function group(rec: Record<string, number>) {
  const groups = new Map<number, string[]>()
  for (const [t, m] of Object.entries(rec)) {
    if (Math.abs(m - 1) < 1e-9) continue
    const key = +m.toFixed(3)
    groups.set(key, [...(groups.get(key) ?? []), t])
  }
  return [...groups].sort((a, b) => b[0] - a[0])
}
