import { HugeiconsIcon } from '@hugeicons/react'
import { Globe02Icon } from '@hugeicons/core-free-icons'
import { GlideSelect } from '../GlideSelect'
import { LANGS, language, type Lang } from '../lib/prefs'

const OPTIONS = (Object.keys(LANGS) as Lang[]).map((l) => ({ value: l, label: LANGS[l] }))

/** The language picker for headers: the app's glide dropdown, with a list wider than the button. */
export default function LanguageMenu({ wide = false }: { wide?: boolean }) {
  const lang = language.use()
  return (
    <GlideSelect label="Language" value={lang} onChange={(l) => language.set(l as Lang)} options={OPTIONS}
      icon={<HugeiconsIcon icon={Globe02Icon} size={18} className="shrink-0" />}
      className={`rounded-xl text-sm font-semibold ring-1 ring-dex-text/10 ${wide ? 'w-full' : 'w-36 sm:w-44'}`} menuClassName={wide ? '!normal-case' : '!left-auto w-48 !normal-case'} />
  )
}
