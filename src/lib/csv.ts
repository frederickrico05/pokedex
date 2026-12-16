export type Mon = { dex: number; cp: number; atk: number | null; def: number | null; sta: number | null }

export function parseCsv(text: string): string[][] {
  const delim = text.split('\n', 1)[0].split(';').length > text.split('\n', 1)[0].split(',').length ? ';' : ','
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === delim) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

// Header names differ between scanner apps, so match by alias (letters only, lowercased).
const ALIASES = {
  dex: ['pokemonnumber', 'nr', 'dexnumber', 'pokedexnumber', 'number'],
  name: ['name', 'pokemon'],
  cp: ['cp'],
  atk: ['atkiv', 'attiv', 'attackiv'],
  def: ['defiv', 'defenseiv'],
  sta: ['staiv', 'hpiv', 'staminaiv'],
}
const MAX_DEX = 1025

export function parseExport(text: string, names: Map<string, number>): Mon[] {
  const [head = [], ...rows] = parseCsv(text.replace(/^﻿/, ''))
  const norm = head.map((h) => h.toLowerCase().replace(/[^a-z]/g, ''))
  const col = (k: keyof typeof ALIASES) => norm.findIndex((h) => ALIASES[k].includes(h))
  const at = { dex: col('dex'), name: col('name'), cp: col('cp'), atk: col('atk'), def: col('def'), sta: col('sta') }
  const int = (v: string | undefined, max: number) => {
    const n = v?.trim() ? Number(v) : NaN
    return Number.isInteger(n) && n >= 0 && n <= max ? n : null
  }
  return rows.slice(0, 6000).flatMap((r) => {
    const dex = int(r[at.dex], MAX_DEX) || names.get((r[at.name] ?? '').trim().toLowerCase().replace(/[ .]+/g, '-'))
    if (!dex) return []
    return [{ dex, cp: int(r[at.cp], 99999) ?? 0, atk: int(r[at.atk], 15), def: int(r[at.def], 15), sta: int(r[at.sta], 15) }]
  })
}

export const ivPercent = (m: Mon) =>
  m.atk === null || m.def === null || m.sta === null ? null : Math.round(((m.atk + m.def + m.sta) / 45) * 100)
