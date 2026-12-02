import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [recovery, setRecovery] = useState(false)
  const user = session?.user ?? null

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') { setProfile(null); setRecovery(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  const loadProfile = useCallback(async (u) => {
    let { data } = await supabase.from('profiles').select('*').eq('user_id', u.id).maybeSingle()
    if (!data) {
      const name = u.user_metadata?.name || u.email.split('@')[0]
      const r = await supabase.from('profiles').insert({ user_id: u.id, name }).select().single()
      data = r.data
    }
    setProfile(data)
  }, [])
  useEffect(() => { if (user) loadProfile(user) }, [user?.id, loadProfile]) // eslint-disable-line

  const value = {
    session, user, profile, loading, recovery, setRecovery,
    refreshProfile: () => user && loadProfile(user),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (name, email, password) =>
      supabase.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: window.location.origin } }),
    signOut: () => supabase.auth.signOut(),
    sendReset: (email) =>
      supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/redefinir` }),
    updatePassword: (password) => supabase.auth.updateUser({ password }),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
