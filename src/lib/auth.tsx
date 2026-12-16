import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

// undefined = still checking, null = signed out
const Ctx = createContext<Session | null | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      // The stored token outlives a deleted account, so ask the server. Network errors keep the session (offline use).
      if (data.session)
        supabase!.auth.getUser().then(({ error }) => {
          if (error && [401, 403, 404].includes(error.status ?? 0)) supabase!.auth.signOut({ scope: 'local' })
        })
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return <Ctx.Provider value={session}>{children}</Ctx.Provider>
}

export const useSession = () => useContext(Ctx)
