import { useSyncExternalStore } from 'react'

/** A setting kept in localStorage that components can subscribe to. */
function pref<T extends string>(key: string, fallback: T, valid: readonly T[], apply: (v: T) => void) {
  const subs = new Set<() => void>()
  const read = (): T => {
    try { const v = localStorage.getItem(key) as T; return valid.includes(v) ? v : fallback } catch { return fallback }
  }
  let value = read()
  apply(value)
  return {
    use: () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, () => value),
    set(v: T) {
      value = v
      try { localStorage.setItem(key, v) } catch { /* private mode: lasts for this visit */ }
      apply(v)
      subs.forEach((f) => f())
    },
  }
}

export const THEMES = ['light', 'dark', 'system'] as const
export type Theme = (typeof THEMES)[number]

const dark = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
const paint = (t: Theme) => {
  const shown = t === 'system' ? (dark?.matches ? 'dark' : 'light') : t
  document.documentElement.dataset.theme = shown
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', shown === 'dark' ? '#0f1220' : '#f1f4fa')
}
export const theme = pref<Theme>('theme', 'light', THEMES, paint)
dark?.addEventListener('change', () => localStorage.getItem('theme') === 'system' && paint('system'))

export const LANGS = { en: 'English', id: 'Bahasa Indonesia', es: 'Español', ja: '日本語' } as const
export type Lang = keyof typeof LANGS
export const language = pref<Lang>('lang', 'en', Object.keys(LANGS) as Lang[], (l) => { document.documentElement.lang = l })
