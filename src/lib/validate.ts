export const normalizeEmail = (s: string) => s.trim().toLowerCase()

export const isEmail = (s: string) =>
  s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)

// Must match Supabase → Sign In / Providers → Email → Email OTP Length.
export const OTP_LEN = 6
export const isOtp = (s: string) => /^\d{6}$/.test(s)

export const PASSWORD_RULES = [
  { id: 'len', label: 'At least 8 characters', test: (p: string) => p.length >= 8 && p.length <= 72 },
  { id: 'lower', label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { id: 'upper', label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { id: 'num', label: 'One number', test: (p: string) => /\d/.test(p) },
  { id: 'sym', label: 'One symbol (e.g. ! @ # $)', test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
] as const

export const passwordOk = (p: string) => PASSWORD_RULES.every((r) => r.test(p))
