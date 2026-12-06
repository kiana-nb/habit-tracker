import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import { makeRedirectUri } from 'expo-auth-session'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

WebBrowser.maybeCompleteAuthSession()

export type AuthResult = { ok: true; needsConfirm?: boolean } | { ok: false; message: string }

interface Auth {
  /** False when the app has no account service: everything stays on this device. */
  configured: boolean
  /** True until the saved session has been looked up. */
  loading: boolean
  session: Session | null
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
  signInWithGoogle: () => Promise<AuthResult>
  signOut: () => Promise<void>
}

const Ctx = createContext<Auth | null>(null)
const fail = (e: { message: string } | null): AuthResult => ({ ok: false, message: e?.message ?? 'Something went wrong' })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(!!supabase)

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    // The token only refreshes while the app is in front.
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') void supabase!.auth.startAutoRefresh(); else void supabase!.auth.stopAutoRefresh() })
    return () => { sub.subscription.unsubscribe(); app.remove() }
  }, [])

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return fail(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return error ? fail(error) : { ok: true }
  }, [])

  const signUp = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return fail(null)
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
    // With email confirmation on, there is no session until the link in the mail is opened.
    return error ? fail(error) : { ok: true, needsConfirm: !data.session }
  }, [])

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return fail(null)
    const redirectTo = makeRedirectUri({ path: 'auth-callback' })
    if (Platform.OS === 'web') {
      // The browser leaves for Google and comes back to this page with a code in the address.
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
      return error ? fail(error) : { ok: true }
    }
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } })
    if (error || !data.url) return fail(error)
    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
    if (res.type !== 'success') return { ok: false, message: '' }
    const code = new URL(res.url).searchParams.get('code')
    if (!code) return fail({ message: 'No sign-in code came back' })
    const out = await supabase.auth.exchangeCodeForSession(code)
    return out.error ? fail(out.error) : { ok: true }
  }, [])

  const signOut = useCallback(async () => { await supabase?.auth.signOut() }, [])

  const value = useMemo<Auth>(() => ({ configured: !!supabase, loading, session, signIn, signUp, signInWithGoogle, signOut }), [loading, session, signIn, signUp, signInWithGoogle, signOut])
  return createElement(Ctx.Provider, { value }, children)
}

export function useAuth(): Auth {
  const a = useContext(Ctx)
  if (!a) throw new Error('useAuth outside AuthProvider')
  return a
}
