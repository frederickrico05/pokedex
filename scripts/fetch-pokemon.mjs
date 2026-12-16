// Snapshots PokeAPI species → src/data/pokemon.json. Run: npm run data
import { writeFileSync } from 'node:fs'

const API = 'https://pokeapi.co/api/v2'
const GEN_END = [151, 251, 386, 493, 649, 721, 809, 905, 1025]
const gen = (id) => GEN_END.findIndex((end) => id <= end) + 1

const get = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url)
    if (res.ok) return res.json()
    await new Promise((r) => setTimeout(r, 500 * (i + 1)))
  }
  throw new Error(`failed: ${url}`)
}

const { count } = await get(`${API}/pokemon-species?limit=1`)
const ids = Array.from({ length: count }, (_, i) => i + 1)
const out = []

// 20 parallel workers; ponytail: fixed pool, fine for a one-off build script
let next = 0
await Promise.all(
  Array.from({ length: 20 }, async () => {
    while (next < ids.length) {
      const id = ids[next++]
      const p = await get(`${API}/pokemon/${id}`)
      out.push({
        id,
        name: p.name,
        types: p.types.map((t) => t.type.name),
        stats: Object.fromEntries(p.stats.map((s) => [s.stat.name, s.base_stat])),
        gen: gen(id),
      })
    }
  }),
)

out.sort((a, b) => a.id - b.id)
writeFileSync(new URL('../src/data/pokemon.json', import.meta.url), JSON.stringify(out))
console.log(`wrote ${out.length} pokemon`)
