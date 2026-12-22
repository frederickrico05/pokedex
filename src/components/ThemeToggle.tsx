import { HugeiconsIcon } from '@hugeicons/react'
import { Moon02Icon, Sun01Icon } from '@hugeicons/core-free-icons'
import { useT } from '../lib/i18n'
import { theme } from '../lib/prefs'

/** One tap between light and dark. The full choice (including System) is in Settings. */
export default function ThemeToggle() {
  const t = useT()
  const current = theme.use()
  const dark = current === 'dark' || (current === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  return (
    <button onClick={() => theme.set(dark ? 'light' : 'dark')} aria-label={t('nav.theme')} title={t('nav.theme')}
      className="grid h-10 w-10 place-items-center rounded-xl text-dex-text/70 transition hover:bg-dex-text/10 hover:text-dex-text">
      <HugeiconsIcon icon={dark ? Sun01Icon : Moon02Icon} size={20} />
    </button>
  )
}
