// Snapshots Pokémon GO data: species, stats and PvP rankings from PvPoke (MIT), raid (PvE) move stats from PokeMiners.
import { readFile, writeFile } from 'node:fs/promises'

const get = async (url) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.json()
}
const PVPOKE = 'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data'
const gm = await get(`${PVPOKE}/gamemaster.json`)
const miners = await get('https://raw.githubusercontent.com/PokeMiners/game_masters/master/latest/latest.json')

const pve = new Map()
for (const x of miners) {
  const m = x.data?.moveSettings
  if (!m) continue
  pve.set(x.templateId.replace(/^V\d+_MOVE_/, ''), [
    m.pokemonType.replace('POKEMON_TYPE_', '').toLowerCase(), m.power ?? 0, m.energyDelta ?? 0, m.durationMs / 1000,
  ])
}
const moves = {}
const move = (id, fast) => {
  const hidden = id.match(/^HIDDEN_POWER_(\w+)$/)
  const m = pve.get(hidden ? 'HIDDEN_POWER_FAST' : fast ? `${id}_FAST` : id)
  if (!m) return false
  moves[id] = hidden ? [hidden[1].toLowerCase(), ...m.slice(1)] : m
  return true
}

const all = gm.pokemon.filter((p) => p.released && p.dex <= 1025 && !p.tags?.includes('duplicate') && !p.speciesId.endsWith('_xs'))
const mons = all.map((p) => ({
  id: p.speciesId, name: p.speciesName, dex: p.dex, types: p.types.filter((t) => t !== 'none'),
  atk: p.baseStats.atk, def: p.baseStats.def, hp: p.baseStats.hp,
  fast: p.fastMoves.filter((m) => move(m, true)), charged: p.chargedMoves.filter((m) => move(m, false)),
  elite: p.eliteMoves, legacy: p.legacyMoves,
}))

const evo = {}
const dexOf = new Map(gm.pokemon.map((p) => [p.speciesId, p.dex]))
for (const p of gm.pokemon) {
  if (!p.family || p.speciesId.includes('_shadow')) continue
  const e = (evo[p.dex] ??= { from: null, to: [] })
  if (p.family.parent) e.from = dexOf.get(p.family.parent) ?? null
  for (const id of p.family.evolutions ?? []) {
    const d = dexOf.get(id)
    if (d && !e.to.includes(d)) e.to.push(d)
  }
}

const pvp = {}
for (const cp of [1500, 2500, 10000]) {
  const rows = await get(`${PVPOKE}/rankings/all/overall/rankings-${cp}.json`)
  pvp[cp] = rows.slice(0, 50).map((r) => ({
    id: r.speciesId, score: r.score,
    moves: r.moveset.map((m) => m.toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')),
  }))
}

const out = new URL('../src/data/go.json', import.meta.url)
const { at, ...old } = JSON.parse(await readFile(out, 'utf8').catch(() => '{}'))
// The stamp only moves when the data does, so a daily run commits nothing on quiet days.
const changed = JSON.stringify(old) !== JSON.stringify({ mons, moves, evo, pvp })
await writeFile(out, JSON.stringify({ at: changed || !at ? Date.now() : at, mons, moves, evo, pvp }))
console.log(mons.length, 'forms,', Object.keys(moves).length, 'moves,', Object.keys(evo).length, 'families')
