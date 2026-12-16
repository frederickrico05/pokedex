import { useState } from 'react'
import { notifyOn, notifySupported, setNotify } from './lib/notify'

export default function Reminders() {
  const [on, setOn] = useState(notifyOn)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = async () => {
    setBusy(true); setError('')
    try { await setNotify(!on); setOn(!on) }
    catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.') }
    finally { setBusy(false) }
  }
  return (
    <section className="rounded-2xl bg-dex-panel p-5">
      <h2 className="font-display text-[10px] text-dex-lens">RAID NOTIFICATIONS</h2>
      <p className="mt-2 text-sm text-white/70">Get told about an hour before new raids, raid hours and Community Days.</p>
      {notifySupported() ? (
        <button onClick={toggle} disabled={busy} aria-pressed={on}
          className={`mt-3 w-full rounded-lg py-2 font-bold disabled:opacity-50 ${on ? 'bg-dex-dark' : 'bg-dex-red'}`}>
          {busy ? 'Please wait…' : on ? '🔕 Turn off notifications' : '🔔 Turn on notifications'}
        </button>
      ) : (
        <p className="mt-2 text-sm text-white/50">This browser doesn't support them. On iPhone, add the site to your Home Screen first.</p>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </section>
  )
}
