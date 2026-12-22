import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon, Download01Icon, Logout01Icon } from '@hugeicons/core-free-icons'
import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GlideSelect } from './GlideSelect'
import { PageHeader, Section, Tabs, primaryBtn, quietBtn } from './components/ui'
import { useSession } from './lib/auth'
import { useT, type Key } from './lib/i18n'
import { APK, REPO, SOURCES } from './lib/links'
import { LANGS, language, theme, type Lang, type Theme } from './lib/prefs'
import { supabase } from './lib/supabase'
import PasswordDialog from './PasswordDialog'
import Reminders from './Reminders'

const THEME_TABS: readonly (readonly [Theme, Key])[] = [['light', 'theme.light'], ['dark', 'theme.dark'], ['system', 'theme.system']]

export default function Settings() {
  const t = useT()
  const email = useSession()?.user.email ?? ''
  const current = theme.use()
  const lang = language.use()
  const [changing, setChanging] = useState(false)
  // The installed app already is the app.
  const inApp = 'Capacitor' in window

  return (
    <div className="mx-auto max-w-2xl p-4 pb-12">
      <PageHeader title={t('settings.title')} sub={t('settings.sub')} />

      <Link to="/profile" className="mb-4 flex items-center gap-3 rounded-2xl bg-dex-panel p-4 transition hover:brightness-[0.98]">
        <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-dex-red text-lg font-bold uppercase">{email[0]}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{email}</span>
          <span className="block text-sm text-dex-text/60">{t('settings.profileLink')}</span>
        </span>
        <HugeiconsIcon icon={ArrowRight01Icon} size={20} className="shrink-0 text-dex-text/40" />
      </Link>

      <Section title={t('profile.security')}>
        <dl className="divide-y divide-dex-text/10 text-sm">
          <div className="flex items-center justify-between gap-3 pb-3">
            <dt className="text-dex-text/60">{t('profile.email')}</dt>
            <dd className="min-w-0 truncate font-semibold">{email}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 pt-3">
            <dt className="text-dex-text/60">{t('profile.passwordLabel')}</dt>
            <dd>
              <button onClick={() => setChanging(true)} aria-haspopup="dialog"
                className="flex items-center gap-2 rounded-lg px-2 py-1 font-semibold hover:bg-dex-text/5">
                <span aria-hidden className="tracking-widest">••••••••</span>
                <span className="text-dex-lens">{t('common.change')}</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} className="text-dex-text/40" />
              </button>
            </dd>
          </div>
        </dl>
      </Section>
      <AnimatePresence>{changing && <PasswordDialog close={() => setChanging(false)} />}</AnimatePresence>

      <Section title={t('settings.appearance')} hint={t('settings.themeHint')}>
        <Tabs tabs={THEME_TABS.map(([id, key]) => [id, t(key)] as const)} value={current} onChange={theme.set} />
      </Section>

      <Section title={t('settings.language')} hint={t('settings.languageHint')}>
        <GlideSelect label={t('settings.language')} value={lang} onChange={(l) => language.set(l as Lang)}
          options={(Object.keys(LANGS) as Lang[]).map((l) => ({ value: l, label: LANGS[l] }))}
          className="rounded-xl bg-dex-dark ring-1 ring-dex-text/10" />
      </Section>

      <div className="mb-4"><Reminders /></div>

      <Section title={t('settings.app')} hint={inApp ? t('settings.inApp') : t('settings.appText')}>
        {!inApp && (
          <>
            <a href={APK} className={`${primaryBtn} inline-flex items-center gap-2`}>
              <HugeiconsIcon icon={Download01Icon} size={18} />{t('settings.download')}
            </a>
            <p className="mt-2 text-xs text-dex-text/50">{t('settings.appNote')}</p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-dex-text/70">
              {(['settings.step1', 'settings.step2', 'settings.step3'] as const).map((k) => <li key={k}>{t(k)}</li>)}
            </ol>
          </>
        )}
      </Section>

      <Section title={t('settings.about')}>
        <h3 className="text-sm font-semibold">{t('settings.sources')}</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {SOURCES.map(([name, url, what]) => (
            <li key={name}><a href={url} target="_blank" rel="noreferrer" className="font-semibold text-dex-lens hover:underline">{name}</a>
              <span className="text-dex-text/50"> · {what}</span></li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-dex-text/50">{t('settings.fan')}</p>
        <a href={REPO} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-dex-lens hover:underline">{t('settings.github')}</a>
      </Section>

      <button onClick={() => supabase?.auth.signOut()} className={`${quietBtn} flex w-full items-center justify-center gap-2`}>
        <HugeiconsIcon icon={Logout01Icon} size={18} />{t('nav.signout')}
      </button>
    </div>
  )
}
