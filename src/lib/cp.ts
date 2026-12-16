// Pokémon GO's CP multipliers for the levels catches arrive at.
const CPM = { 15: 0.51739395, 20: 0.5974, 25: 0.667934, 30: 0.7317, 35: 0.76156384, 50: 0.8403 } as const
export type Level = keyof typeof CPM

type Stats = { atk: number; def: number; hp: number }

/** CP with the same IV (0–15) in all three stats. */
export const cp = (s: Stats, level: Level, iv: number) =>
  Math.max(10, Math.floor(((s.atk + iv) * Math.sqrt(s.def + iv) * Math.sqrt(s.hp + iv) * CPM[level] ** 2) / 10))

// min = the lowest IV that source can give.
export const CATCHES: { from: string; level: Level; min: number }[] = [
  { from: 'Field research', level: 15, min: 10 },
  { from: 'Raid or egg', level: 20, min: 10 },
  { from: 'Raid, weather boosted', level: 25, min: 10 },
  { from: 'Wild (highest level)', level: 30, min: 0 },
  { from: 'Wild, weather boosted', level: 35, min: 4 },
]
