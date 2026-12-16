import { expect, test } from 'vitest'
import { isEmail, isOtp, normalizeEmail, passwordOk } from './validate'

test('password needs 8+ chars, upper, lower, number, symbol', () => {
  expect(passwordOk('Abcdef1!')).toBe(true)
  expect(passwordOk('Abcde1!')).toBe(false) // 7 chars
  expect(passwordOk('abcdefg1!')).toBe(false) // no upper
  expect(passwordOk('ABCDEFG1!')).toBe(false) // no lower
  expect(passwordOk('Abcdefgh!')).toBe(false) // no number
  expect(passwordOk('Abcdefg12')).toBe(false) // no symbol
  expect(passwordOk('Aa1!' + 'x'.repeat(70))).toBe(false) // >72 (bcrypt limit)
})
test('email', () => {
  expect(isEmail(normalizeEmail('  Ash@Pallet.TOWN '))).toBe(true)
  expect(normalizeEmail('  Ash@Pallet.TOWN ')).toBe('ash@pallet.town')
  for (const bad of ['', 'ash', 'a@b', 'a b@c.com', '@c.com']) expect(isEmail(bad)).toBe(false)
})
test('otp', () => {
  expect(isOtp('123456')).toBe(true)
  expect(isOtp('12345')).toBe(false)
  expect(isOtp('12345678')).toBe(false)
  expect(isOtp('12a456')).toBe(false)
})
