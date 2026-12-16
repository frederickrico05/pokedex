import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { Navigate } from 'react-router-dom'
import { useSession } from './lib/auth'
import { supabase } from './lib/supabase'
import { PASSWORD_RULES, isEmail, isOtp, normalizeEmail, passwordOk } from './lib/validate'
import { Pokeball } from './Pokeball'

type Mode = 'in' | 'up' | 'otp'
const SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY as string | undefined
const COOLDOWN = 60

export default function Login() {
  const session = useSession()
  const [mode, setMode] = useState<Mode>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [code, setCode] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [shake, setShake] = useState(0)
  const [token, setToken] = useState('')
  const [wait, setWait] = useState(0)
  const ts = useRef<TurnstileInstance>(null)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  if (session) return <Navigate to="/" replace />

  const em = normalizeEmail(email)
  const captchaOk = !SITEKEY || !!token
  const valid =
    mode === 'otp' ? isOtp(code)
    : isEmail(em) && captchaOk && (mode === 'in' ? password.length > 0 : passwordOk(password) && password === confirm)

  const fail = (text: string) => { setMsg({ ok: false, text }); setShake((n) => n + 1) }
  // Turnstile tokens are single-use: always get a fresh one after any request.
  const freshCaptcha = () => { setToken(''); ts.current?.reset() }
  const go = (m: Mode) => { setMode(m); setMsg(null); setCode(''); setConfirm('') }

  const sendCode = async () => {
    const { error } = await supabase!.auth.resend({ type: 'signup', email: em, options: { captchaToken: token } })
    freshCaptcha()
    if (error) return fail(error.message)
    setWait(COOLDOWN)
    setMsg({ ok: true, text: `We sent a code to ${em}.` })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !valid || busy) return
    setBusy(true); setMsg(null)
    try {
      if (mode === 'otp') {
        const { error } = await supabase.auth.verifyOtp({ email: em, token: code, type: 'signup' })
        if (error) fail('Invalid or expired code.')
        return // success → AuthProvider sets the session → Navigate above
      }
      const opts = { captchaToken: token }
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password, options: opts })
        freshCaptcha()
        if (error?.code === 'email_not_confirmed') { setMode('otp'); setMsg({ ok: false, text: 'Verify your email first. Request a new code below.' }) }
        else if (error) fail('Invalid email or password.')
      } else {
        const { error } = await supabase.auth.signUp({ email: em, password, options: opts })
        freshCaptcha()
        if (error) return fail(error.message)
        setMode('otp'); setWait(COOLDOWN)
        setMsg({ ok: true, text: `If ${em} can be registered, we sent a code to it.` })
      }
    } finally {
      setBusy(false)
    }
  }

  const field = 'w-full rounded-xl border-2 border-white/10 bg-dex-dark px-4 py-3 outline-none transition focus:border-dex-lens'
  const title = mode === 'otp' ? 'Enter your code' : 'Log in to track every Pokémon you catch.'

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-dex-red/30 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-dex-lens/25 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 140, damping: 18 }}
        className="relative w-full max-w-sm"
      >
        <div className="mb-6 flex flex-col items-center gap-4">
          <Pokeball size={88} spin={busy} />
          <h1 className="font-display text-lg leading-relaxed">POKÉDEX GO</h1>
          <p className="text-center text-sm text-white/60">{title}</p>
        </div>

        <motion.div
          key={shake} animate={shake ? { x: [0, -10, 10, -8, 8, 0] } : undefined} transition={{ duration: 0.4 }}
          className="rounded-3xl border-4 border-dex-red bg-dex-panel p-5 shadow-2xl"
        >
          {!supabase ? (
            <p className="text-sm text-white/70">Login isn't configured (missing Supabase keys).</p>
          ) : (
            <>
              {mode !== 'otp' && (
                <div role="tablist" className="mb-4 grid grid-cols-2 rounded-xl bg-dex-dark p-1">
                  {(['in', 'up'] as const).map((m) => (
                    <button key={m} role="tab" aria-selected={mode === m} type="button" onClick={() => go(m)}
                      className="relative rounded-lg py-2 text-sm font-bold">
                      {mode === m && (
                        <motion.span layoutId="tab" className="absolute inset-0 rounded-lg bg-dex-red"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                      )}
                      <span className="relative">{m === 'in' ? 'Log in' : 'Create account'}</span>
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={submit} className="space-y-3" noValidate>
                {mode === 'otp' ? (
                  <>
                    <p className="text-sm text-white/70">Enter the code we emailed to <b>{em}</b>.</p>
                    <input
                      inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456" aria-label="Verification code"
                      className={`${field} text-center font-display text-lg tracking-[0.4em]`}
                    />
                  </>
                ) : (
                  <>
                    <input
                      type="email" required autoComplete="email" maxLength={254} value={email}
                      onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email"
                      aria-invalid={!!email && !isEmail(em)} className={field}
                    />
                    <div className="relative">
                      <input
                        type={show ? 'text' : 'password'} maxLength={72}
                        autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                        value={password} onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password" aria-label="Password" className={`${field} pr-16`}
                      />
                      <button type="button" onClick={() => setShow((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-dex-lens">
                        {show ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {mode === 'up' && (
                      <>
                        <input
                          type={show ? 'text' : 'password'} maxLength={72} autoComplete="new-password"
                          value={confirm} onChange={(e) => setConfirm(e.target.value)}
                          placeholder="Confirm password" aria-label="Confirm password"
                          aria-invalid={!!confirm && confirm !== password} className={field}
                        />
                        <ul className="space-y-1 text-xs" aria-label="Password requirements">
                          {[...PASSWORD_RULES.map((r) => ({ id: r.id, label: r.label, ok: r.test(password) })),
                            { id: 'match', label: 'Passwords match', ok: !!confirm && confirm === password }].map((r) => (
                            <li key={r.id} className={r.ok ? 'text-green-400' : 'text-white/50'}>
                              {r.ok ? '✓' : '○'} {r.label}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </>
                )}

                {mode !== 'otp' && SITEKEY && (
                  <Turnstile ref={ts} siteKey={SITEKEY} onSuccess={setToken} onExpire={() => setToken('')}
                    onError={() => setToken('')} options={{ theme: 'dark', size: 'flexible' }} />
                )}

                <motion.button whileTap={{ scale: 0.97 }} disabled={busy || !valid}
                  className="w-full rounded-xl bg-dex-red py-3 font-bold shadow-lg disabled:opacity-40">
                  {busy ? 'Please wait…' : mode === 'otp' ? 'Verify' : mode === 'in' ? 'Start your journey' : 'Create my account'}
                </motion.button>
              </form>

              {mode === 'otp' && (
                <div className="mt-3 space-y-2 text-center text-sm">
                  {SITEKEY && (
                    <Turnstile ref={ts} siteKey={SITEKEY} onSuccess={setToken} onExpire={() => setToken('')}
                      onError={() => setToken('')} options={{ theme: 'dark', size: 'flexible' }} />
                  )}
                  <button type="button" onClick={sendCode} disabled={wait > 0 || !captchaOk || !isEmail(em)}
                    className="text-dex-lens disabled:opacity-40">
                    {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
                  </button>
                  <div><button type="button" onClick={() => go('in')} className="text-white/50">← Back</button></div>
                </div>
              )}

              <AnimatePresence>
                {msg && (
                  <motion.p role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0 }} className={`mt-3 text-sm ${msg.ok ? 'text-green-400' : 'text-red-400'}`}>
                    {msg.text}
                  </motion.p>
                )}
              </AnimatePresence>
            </>
          )}
        </motion.div>
      </motion.div>
    </main>
  )
}
