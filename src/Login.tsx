import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { Navigate } from 'react-router-dom'
import { useSession } from './lib/auth'
import { supabase } from './lib/supabase'
import { OTP_LEN, PASSWORD_RULES, isEmail, isOtp, normalizeEmail, passwordOk } from './lib/validate'
import { OtpInput } from './OtpInput'
import AppLoginShell from './AppLoginShell'
import LanguageMenu from './components/LanguageMenu'
import ThemeToggle from './components/ThemeToggle'
import { Pokeball } from './Pokeball'

type Mode = 'in' | 'up' | 'otp' | 'forgot' | 'reset'
const SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY as string | undefined
const COOLDOWN = 60
const APP = 'Capacitor' in window // the Android app gets its own screen
const friendly = (e: { code?: string; message: string }) =>
  e.code === 'over_email_send_rate_limit' ? 'Too many emails sent. Please wait a while and try again.' : e.message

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
  const formRef = useRef<HTMLFormElement>(null)
  const origin = useRef<Mode>('up')

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  useEffect(() => {
    if (mode === 'otp' && code.length === OTP_LEN) formRef.current?.requestSubmit()
  }, [mode, code])

  // Verifying a reset code signs the user in, so stay here until the new password is saved.
  if (session && mode !== 'reset') return <Navigate to="/" replace />

  const em = normalizeEmail(email)
  const captchaOk = !SITEKEY || !!token
  const newPassword = passwordOk(password) && password === confirm
  const valid =
    mode === 'otp' ? isOtp(code)
    : mode === 'reset' ? isOtp(code) && newPassword
    : isEmail(em) && captchaOk && (mode === 'forgot' || (mode === 'in' ? password.length > 0 : newPassword))

  const fail = (text: string) => { setMsg({ ok: false, text }); setShake((n) => n + 1) }
  // Turnstile tokens are single-use: always get a fresh one after any request.
  const freshCaptcha = () => { setToken(''); ts.current?.reset() }
  const go = (m: Mode) => { setMode(m); setMsg(null); setCode(''); setConfirm('') }

  const sendCode = async () => {
    const { error } = await supabase!.auth.resend({ type: 'signup', email: em, options: { captchaToken: token } })
    freshCaptcha()
    if (error) return fail(friendly(error))
    setWait(COOLDOWN)
    setMsg({ ok: true, text: `We sent a new code to ${em}.` })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !valid || busy) return
    setBusy(true); setMsg(null)
    try {
      if (mode === 'otp') {
        const { error } = await supabase.auth.verifyOtp({ email: em, token: code, type: 'signup' })
        if (error) { fail('Invalid or expired code.'); setCode('') }
        return // success → AuthProvider sets the session → Navigate above
      }
      if (mode === 'reset') {
        if (!session) {
          const { error } = await supabase.auth.verifyOtp({ email: em, token: code, type: 'recovery' })
          if (error) { setCode(''); return fail('Invalid or expired code.') }
        }
        const { error } = await supabase.auth.updateUser({ password })
        if (error) return fail(friendly(error))
        return setMode('in') // signed in already, so this navigates to the app
      }
      const opts = { captchaToken: token }
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(em, opts)
        freshCaptcha()
        if (error) return fail(friendly(error))
        setPassword(''); go('reset')
        return setMsg({ ok: true, text: `If ${em} has an account, we sent it a code.` })
      }
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password, options: opts })
        freshCaptcha()
        if (error?.code === 'email_not_confirmed') { origin.current = 'in'; setMode('otp'); setMsg({ ok: false, text: 'Verify your email first. Request a new code below.' }) }
        else if (error) fail('Invalid email or password.')
      } else {
        const { data, error } = await supabase.auth.signUp({ email: em, password, options: opts })
        freshCaptcha()
        if (error) return fail(friendly(error))
        // Supabase answers a sign-up for an already-verified email with a user that has no identities.
        // ponytail: telling the visitor reveals that the email is registered; Turnstile limits bulk probing.
        if (data.user?.identities?.length === 0) {
          go('in')
          return fail('An account with this email already exists. Log in instead.')
        }
        origin.current = 'up'; setMode('otp'); setWait(COOLDOWN)
        setMsg({ ok: true, text: `We sent a code to ${em}.` })
      }
    } finally {
      setBusy(false)
    }
  }

  // App: tall filled fields and big touch targets. Web: the compact bordered card.
  const field = APP
    ? 'h-14 w-full rounded-2xl bg-dex-dark px-5 text-base outline-none ring-dex-lens transition focus:ring-2'
    : 'w-full rounded-xl border-2 border-dex-text/10 bg-dex-dark px-4 py-3 outline-none transition focus:border-dex-lens'
  const title = mode === 'otp' ? 'Enter your code' : mode === 'forgot' || mode === 'reset' ? 'Reset your password'
    : !APP ? 'Log in to open your Pokédex.' : mode === 'in' ? 'Welcome back, Trainer' : 'Create your account'
  const captchaTheme = APP && document.documentElement.dataset.theme !== 'dark' ? 'light' : 'dark'

  const body = !supabase ? (
    <p className="text-sm text-dex-text/70">Login isn't configured (missing Supabase keys).</p>
  ) : (
    <>
      {!APP && (mode === 'in' || mode === 'up') && (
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

      <form ref={formRef} onSubmit={submit} className="space-y-3" noValidate>
        {mode === 'otp' ? (
          <>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-dex-dark px-3 py-2 text-sm">
              <span className="min-w-0 truncate text-dex-text/80">✉ {em}</span>
              <button type="button" onClick={() => go(origin.current)} className="shrink-0 text-dex-lens">Change</button>
            </div>
            <p className="text-sm text-dex-text/60">Enter the 6-digit code we emailed you.</p>
            <OtpInput value={code} onChange={setCode} length={OTP_LEN} disabled={busy} />
          </>
        ) : (
          <>
            {mode === 'reset' && <OtpInput value={code} onChange={setCode} length={OTP_LEN} disabled={busy} />}
            {mode !== 'reset' && <input
              type="email" required autoComplete="email" maxLength={254} value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email"
              aria-invalid={!!email && !isEmail(em)} className={field}
            />}
            {mode !== 'forgot' && <div className="relative">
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
            </div>}
            {(mode === 'up' || mode === 'reset') && (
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
                    <li key={r.id} className={r.ok ? 'text-green-600' : 'text-dex-text/50'}>
                      {r.ok ? '✓' : '○'} {r.label}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}

        {mode !== 'otp' && mode !== 'reset' && SITEKEY && (
          <Turnstile ref={ts} siteKey={SITEKEY} onSuccess={setToken} onExpire={() => setToken('')}
            onError={() => setToken('')} options={{ theme: captchaTheme, size: 'flexible' }} />
        )}

        <motion.button whileTap={{ scale: 0.97 }} disabled={busy || !valid}
          className={`w-full bg-dex-red font-bold shadow-lg disabled:opacity-40 ${APP ? 'h-14 rounded-full text-lg' : 'rounded-xl py-3'}`}>
          {busy ? 'Please wait…' : { in: 'Start your journey', up: 'Create my account', otp: 'Verify', forgot: 'Email me a code', reset: 'Save new password' }[mode]}
        </motion.button>
      </form>

      {(mode === 'in' || (!APP && (mode === 'forgot' || mode === 'reset'))) && (
        <button type="button" onClick={() => { setPassword(''); go(mode === 'in' ? 'forgot' : 'in') }}
          className={`mt-3 w-full text-sm text-dex-lens ${APP ? 'min-h-11' : ''}`}>
          {mode === 'in' ? 'Forgot password?' : '← Back to log in'}
        </button>
      )}

      {mode === 'otp' && (
        <div className="mt-4">
          {SITEKEY && (
            // Hidden unless Cloudflare needs the user to interact; token is used for resend.
            <Turnstile ref={ts} siteKey={SITEKEY} onSuccess={setToken} onExpire={() => setToken('')}
              onError={() => setToken('')} options={{ theme: captchaTheme, appearance: 'interaction-only' }} />
          )}
          <button
            type="button" onClick={sendCode} disabled={wait > 0 || !captchaOk || !isEmail(em)}
            className="relative w-full overflow-hidden rounded-xl border-2 border-dex-lens/40 py-2.5 text-sm font-bold text-dex-lens transition enabled:hover:bg-dex-lens/10 disabled:text-dex-text/40"
          >
            {wait > 0 && (
              <motion.span aria-hidden className="absolute inset-y-0 left-0 bg-dex-lens/15"
                initial={false} animate={{ width: `${(wait / COOLDOWN) * 100}%` }}
                transition={{ duration: 1, ease: 'linear' }} />
            )}
            <span className="relative">
              {wait > 0 ? `Resend code in ${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}` : !captchaOk ? 'Just a moment…' : '↻ Resend code'}
            </span>
          </button>
        </div>
      )}

      <AnimatePresence>
        {msg && (
          <motion.p role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0 }} className={`mt-3 text-sm ${msg.ok ? 'text-green-600' : 'text-red-500'}`}>
            {msg.text}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  )

  if (APP) return (
    <AppLoginShell title={title} busy={busy} back={mode === 'in' || mode === 'up' ? undefined : () => { setPassword(''); go(mode === 'otp' ? origin.current : 'in') }}>
      <motion.div key={shake} animate={shake ? { x: [0, -10, 10, -8, 8, 0] } : undefined} transition={{ duration: 0.4 }} className="flex flex-1 flex-col">
        {body}
        {supabase && (mode === 'in' || mode === 'up') && (
          <p className="mt-auto pt-6 text-center text-sm text-dex-text/60">
            {mode === 'in' ? 'New trainer?' : 'Already have an account?'}{' '}
            <button type="button" onClick={() => go(mode === 'in' ? 'up' : 'in')} className="min-h-11 px-1 font-bold text-dex-lens">
              {mode === 'in' ? 'Create account' : 'Log in'}
            </button>
          </p>
        )}
      </motion.div>
    </AppLoginShell>
  )

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div className="absolute right-3 top-3 z-10 flex"><LanguageMenu /><ThemeToggle /></div>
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
          <p className="text-center text-sm text-dex-text/60">{title}</p>
        </div>

        <motion.div
          key={shake} animate={shake ? { x: [0, -10, 10, -8, 8, 0] } : undefined} transition={{ duration: 0.4 }}
          className="rounded-3xl bg-dex-panel p-5 shadow-2xl ring-1 ring-dex-text/10"
        >
          {body}
        </motion.div>
      </motion.div>
    </main>
  )
}
