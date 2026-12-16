import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Navigate } from 'react-router-dom'
import { useSession } from './lib/auth'
import { supabase } from './lib/supabase'
import { Pokeball } from './Pokeball'

type Mode = 'in' | 'up'

export default function Login() {
  const session = useSession()
  const [mode, setMode] = useState<Mode>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [shake, setShake] = useState(0)

  if (session) return <Navigate to="/" replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg(null)
    const { data, error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
    setBusy(false)
    if (error) { setMsg({ ok: false, text: error.message }); setShake((n) => n + 1) }
    else if (mode === 'up' && !data.session) setMsg({ ok: true, text: 'Account created! Check your email to confirm, then sign in.' })
    // signed in → AuthProvider updates → Navigate above
  }

  const field =
    'w-full rounded-xl border-2 border-white/10 bg-dex-dark px-4 py-3 outline-none transition focus:border-dex-lens'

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
          <Pokeball size={96} spin={busy} />
          <h1 className="font-display text-lg leading-relaxed">POKÉDEX GO</h1>
          <p className="text-center text-sm text-white/60">Log in to track every Pokémon you catch.</p>
        </div>

        <motion.div
          key={shake}
          animate={shake ? { x: [0, -10, 10, -8, 8, 0] } : undefined}
          transition={{ duration: 0.4 }}
          className="rounded-3xl border-4 border-dex-red bg-dex-panel p-5 shadow-2xl"
        >
          {!supabase ? (
            <p className="text-sm text-white/70">Login isn't configured (missing Supabase keys).</p>
          ) : (
            <>
              <div role="tablist" className="mb-4 grid grid-cols-2 rounded-xl bg-dex-dark p-1">
                {(['in', 'up'] as const).map((m) => (
                  <button
                    key={m} role="tab" aria-selected={mode === m} type="button"
                    onClick={() => { setMode(m); setMsg(null) }}
                    className="relative rounded-lg py-2 text-sm font-bold"
                  >
                    {mode === m && (
                      <motion.span layoutId="tab" className="absolute inset-0 rounded-lg bg-dex-red"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                    )}
                    <span className="relative">{m === 'in' ? 'Log in' : 'Create account'}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={submit} className="space-y-3">
                <input
                  type="email" required autoComplete="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email"
                  className={field}
                />
                <div className="relative">
                  <input
                    type={show ? 'text' : 'password'} required minLength={6}
                    autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 6 characters)" aria-label="Password"
                    className={`${field} pr-16`}
                  />
                  <button
                    type="button" onClick={() => setShow((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-dex-lens"
                  >
                    {show ? 'Hide' : 'Show'}
                  </button>
                </div>
                <motion.button
                  whileTap={{ scale: 0.97 }} disabled={busy}
                  className="w-full rounded-xl bg-dex-red py-3 font-bold shadow-lg disabled:opacity-60"
                >
                  {busy ? 'Please wait…' : mode === 'in' ? 'Start your journey' : 'Create my account'}
                </motion.button>
              </form>

              <AnimatePresence>
                {msg && (
                  <motion.p
                    role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0 }}
                    className={`mt-3 text-sm ${msg.ok ? 'text-green-400' : 'text-red-400'}`}
                  >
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
