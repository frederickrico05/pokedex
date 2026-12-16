export type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'item'; text: string; line: number; checked: boolean | null }
  | { kind: 'table'; rows: string[][] }
export type Section = { title: string; blocks: Block[] }

const strip = (s: string) => s.replace(/\*\*/g, '').trim()

/** The small slice of Markdown a goals list needs: headings, tables, lists, checkboxes. "##" starts a section. */
export function parseRoadmap(md: string): Section[] {
  const sections: Section[] = [{ title: '', blocks: [] }]
  md.split('\n').forEach((raw, line) => {
    const t = raw.trim()
    const blocks = sections[sections.length - 1].blocks
    if (!t || /^-{3,}$/.test(t)) return
    const h = t.match(/^(#{1,4})\s+(.*)/)
    if (h) {
      if (h[1].length === 2) sections.push({ title: strip(h[2]), blocks: [] })
      else if (h[1].length > 2) blocks.push({ kind: 'heading', text: strip(h[2]) })
      return
    }
    if (t.startsWith('|')) {
      if (/^[|\s:-]+$/.test(t)) return // the header divider
      const row = t.replace(/^\||\|$/g, '').split('|').map(strip)
      const last = blocks[blocks.length - 1]
      if (last?.kind === 'table') last.rows.push(row)
      else blocks.push({ kind: 'table', rows: [row] })
      return
    }
    const item = t.match(/^[-*]\s+(?:\[([ xX])\]\s+)?(.*)/)
    if (item) blocks.push({ kind: 'item', text: strip(item[2]), line, checked: item[1] === undefined ? null : item[1] !== ' ' })
    else blocks.push({ kind: 'text', text: strip(t) })
  })
  return sections.filter((s) => s.blocks.length)
}

/** Ticks or unticks the checkbox on one line. */
export const toggleLine = (md: string, line: number) =>
  md.split('\n').map((l, i) => (i === line ? l.replace(/\[([ xX])\]/, (_, c) => (c === ' ' ? '[x]' : '[ ]')) : l)).join('\n')

/** Raid bosses that are on the list and not ticked yet. "Mega X" goals only match Mega raids. */
export function wanted<T extends { name: string }>(md: string, bosses: T[]): T[] {
  const open = md.split('\n').filter((l) => /^\s*[-*]\s+\[ \]/.test(l)).map((l) => l.toLowerCase())
  return bosses.filter((b) => {
    const base = b.name.replace(/^(Mega|Shadow|Primal) | \(.*\)| [XY]$/g, '').toLowerCase()
    const mega = b.name.startsWith('Mega ')
    return open.some((l) => new RegExp(`\\b${base}\\b`).test(l) && (mega || !/\b(mega|primal)\b/.test(l)))
  })
}
