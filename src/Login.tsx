import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from './lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')

  if (!supabase)
    return (
      <Shell>
        <p className="text-white/70">Login isn't configured yet (missing Supabase keys). The Pokédex still works locally.</p>
      </Shell>
    )

  const magic = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase!.auth.signInWithOtp({
      email, options: { emailRedirectTo: window.location.origin },
    })
    setMsg(error ? error.message : 'Check your email for the sign-in link.')
  }
  const google = () =>
    supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })

  return (
    <Shell>
      <button onClick={google} className="w-full rounded-lg bg-white py-2 font-bold text-black">
        Continue with Google
      </button>
      <div className="my-4 text-center text-xs text-white/40">or</div>
      <form onSubmit={magic} className="space-y-2">
        <input
          type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com" aria-label="Email"
          className="w-full rounded-lg bg-dex-dark px-3 py-2 outline-none focus:ring-2 focus:ring-dex-lens"
        />
        <button className="w-full rounded-lg bg-dex-red py-2 font-bold">Email me a sign-in link</button>
      </form>
      {msg && <p role="status" className="mt-3 text-sm text-dex-lens">{msg}</p>}
    </Shell>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm p-4">
      <Link to="/" className="text-dex-lens">← Dex</Link>
      <div className="mt-4 rounded-2xl border-4 border-dex-red bg-dex-panel p-5">{children}</div>
    </div>
  )
}
