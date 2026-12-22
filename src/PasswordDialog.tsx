import { useEffect, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons'
import { motion } from 'motion/react'
import { field, label, primaryBtn, quietBtn } from './components/ui'
import { useT } from './lib/i18n'
import { supabase } from './lib/supabase'
import { PASSWORD_RULES, passwordOk } from './lib/validate'

/** A pop-up for choosing a new password. */
export default function PasswordDialog({ close }: { close: () => void }) {
  const t = useT()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const first = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', esc)
    first.current?.focus()
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc) }
  }, [close])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passwordOk(pw)) return
    if (pw !== pw2) return setMsg({ ok: false, text: t('profile.mismatch') })
    setBusy(true)
    const { error } = await supabase!.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setMsg({ ok: false, text: /reauth|recent/i.test(error.message) ? t('profile.reauth') : error.message })
    setPw(''); setPw2('')
    setMsg({ ok: true, text: t('profile.pwSaved') })
  }
  const done = msg?.ok

  return (
    <motion.div className="fixed inset-0 z-40 grid place-items-center bg-black/50 p-4 backdrop-blur-[2px]" onClick={close}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div role="dialog" aria-modal="true" aria-label={t('profile.password')} onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-dex-panel p-5 shadow-2xl ring-1 ring-dex-text/10"
        initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, scale: 0.97 }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('profile.password')}</h2>
          <button onClick={close} aria-label={t('nav.close')} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-dex-text/10">
            <HugeiconsIcon icon={Cancel01Icon} size={20} />
          </button>
        </div>

        {done ? (
          <>
            <p role="status" className="mb-4 rounded-xl bg-green-500/15 p-3 text-sm font-semibold text-green-600">✓ {msg.text}</p>
            <button onClick={close} className={`${primaryBtn} w-full`}>OK</button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {([[t('profile.newPassword'), pw, setPw, 'new-password', first], [t('profile.confirm'), pw2, setPw2, 'confirm-password', undefined]] as const).map(([text, value, set, id, ref]) => (
              <div key={id}>
                <label htmlFor={id} className={label}>{text}</label>
                <input id={id} ref={ref} type={show ? 'text' : 'password'} autoComplete="new-password" value={value}
                  onChange={(e) => set(e.target.value)} maxLength={72} className={field} />
              </div>
            ))}
            <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
              className="flex items-center gap-1.5 text-xs font-semibold text-dex-text/60 hover:text-dex-text">
              <HugeiconsIcon icon={show ? ViewOffIcon : ViewIcon} size={16} />{t('profile.show')}
            </button>
            <ul className="grid gap-1 text-xs sm:grid-cols-2">
              {PASSWORD_RULES.map((r) => (
                <li key={r.id} className={r.test(pw) ? 'text-green-600' : 'text-dex-text/50'}>{r.test(pw) ? '✓' : '○'} {r.label}</li>
              ))}
            </ul>
            {msg && <p role="alert" className="text-sm text-red-500">{msg.text}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={close} className={quietBtn}>{t('common.cancel')}</button>
              <button disabled={busy || !passwordOk(pw) || !pw2} className={`${primaryBtn} flex-1`}>{busy ? '…' : t('profile.update')}</button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}
