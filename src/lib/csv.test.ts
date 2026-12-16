import { expect, test } from 'vitest'
import { ivPercent, parseExport } from './csv'

const names = new Map([['pikachu', 25], ['mr-mime', 122]])

test('reads number, CP and IVs; handles quotes and CRLF', () => {
  const csv = 'Name,Pokemon Number,CP,Atk IV,Def IV,Sta IV\r\n"Gya, big",130,3000,15,15,15\r\n'
  const [m] = parseExport(csv, names)
  expect(m).toEqual({ dex: 130, cp: 3000, atk: 15, def: 15, sta: 15 })
  expect(ivPercent(m)).toBe(100)
})
test('falls back to name, keeps unknown IVs as null, drops junk rows', () => {
  const out = parseExport('Name;CP;ØATT IV\nMr. Mime;500;99\nNotamon;1;1\n', names)
  expect(out).toEqual([{ dex: 122, cp: 500, atk: null, def: null, sta: null }])
  expect(ivPercent(out[0])).toBeNull()
})
test('unrecognised file gives nothing', () => expect(parseExport('a,b\n1,2', names)).toEqual([]))
