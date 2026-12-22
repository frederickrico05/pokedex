import { useState } from 'react'
import { Section, primaryBtn, quietBtn } from './components/ui'
import { useT } from './lib/i18n'
import { notifyOn, notifySupported, setNotify } from './lib/notify'

export default function Reminders() {
  const t = useT()
  const [on, setOn] = useState(notifyOn)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = async () => {
    setBusy(true); setError('')
    try { await setNotify(!on); setOn(!on) }
    catch (e) { setError(e instanceof Error ? e.message : t('common.error')) }
    finally { setBusy(false) }
  }
  return (
    <Section title={t('settings.notifications')} hint={t('notif.hint')}>
      {notifySupported() ? (
        <button onClick={toggle} disabled={busy} aria-pressed={on} className={`w-full ${on ? quietBtn : primaryBtn}`}>
          {busy ? '…' : on ? `🔕 ${t('notif.off')}` : `🔔 ${t('notif.on')}`}
        </button>
      ) : (
        <p className="text-sm text-dex-text/60">{t('notif.unsupported')}</p>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
    </Section>
  )
}
