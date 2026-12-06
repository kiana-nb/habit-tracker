import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from './supabase'
import { useAuth } from './auth'
import { fingerprint, mergeData } from './merge'
import { migrate, useStore } from './store'
import type { AppData } from './types'

export type SyncState = 'off' | 'syncing' | 'synced' | 'offline' | 'error'

interface Sync { state: SyncState; lastSync: number | null; syncNow: () => Promise<void> }
const Ctx = createContext<Sync>({ state: 'off', lastSync: null, syncNow: async () => {} })

/** What this device last agreed on with the server: the server's stamp and the data's fingerprint at that moment. */
interface Meta { stamp: string; print: string; user: string }
const META_KEY = 'habit-tracker:sync'

/**
 * Keeps this device's data and the account's copy the same. Local first: the app always works from the device's
 * copy; after a change it pushes (if the server still has what this device last saw), and it pulls when the app comes
 * to the front, on a timer and when the server says something changed. If both sides changed they are merged.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const { data, replaceAll } = useStore()
  const user = session?.user.id
  const [state, setState] = useState<SyncState>('off')
  const [lastSync, setLastSync] = useState<number | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data
  const busy = useRef(false)
  const again = useRef(false)

  const reconcile = useCallback(async () => {
    if (!supabase || !user) return
    if (busy.current) { again.current = true; return }
    busy.current = true
    setState('syncing')
    try {
      const raw = await AsyncStorage.getItem(META_KEY)
      let meta: Meta | null = raw ? (JSON.parse(raw) as Meta) : null
      if (meta?.user !== user) meta = null
      const remember = (m: Meta) => AsyncStorage.setItem(META_KEY, JSON.stringify(m))
      const local = dataRef.current

      const { data: row, error } = await supabase.from('user_data').select('data, updated_at').eq('user_id', user).maybeSingle()
      if (error) throw error

      const push = async (body: AppData, ifStamp: string | null) => {
        const q = ifStamp
          ? supabase!.from('user_data').update({ data: body }).eq('user_id', user).eq('updated_at', ifStamp)
          : supabase!.from('user_data').upsert({ user_id: user, data: body })
        const { data: out, error: e } = await q.select('updated_at')
        if (e) throw e
        return out?.[0]?.updated_at as string | undefined
      }

      if (!row) {
        const stamp = await push(local, null)
        if (stamp) await remember({ stamp, print: fingerprint(local), user })
      } else {
        const dirty = !meta || fingerprint(local) !== meta.print
        const changedOnServer = !meta || row.updated_at !== meta.stamp
        if (!changedOnServer && dirty) {
          const stamp = await push(local, row.updated_at)
          // Someone wrote in between: try again from the top, which merges.
          if (!stamp) again.current = true
          else await remember({ stamp, print: fingerprint(local), user })
        } else if (changedOnServer) {
          const remote = migrate(JSON.stringify(row.data))
          const next = dirty ? mergeData(local, remote) : remote
          if (fingerprint(next) !== fingerprint(local)) replaceAll(next)
          if (dirty && fingerprint(next) !== fingerprint(remote)) {
            const stamp = await push(next, row.updated_at)
            if (stamp) await remember({ stamp, print: fingerprint(next), user })
            else again.current = true
          } else await remember({ stamp: row.updated_at, print: fingerprint(next), user })
        }
      }
      setState('synced')
      setLastSync(Date.now())
    } catch (e) {
      const offline = /network|fetch|failed to/i.test(String((e as Error)?.message))
      setState(offline ? 'offline' : 'error')
    } finally {
      busy.current = false
      if (again.current) { again.current = false; void reconcile() }
    }
  }, [user, replaceAll])

  // On sign-in, and whenever the app comes to the front.
  useEffect(() => {
    if (!user) { setState('off'); return }
    void reconcile()
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void reconcile() })
    const timer = setInterval(() => { void reconcile() }, 60_000)
    return () => { sub.remove(); clearInterval(timer) }
  }, [user, reconcile])

  // A change on this device goes up a moment later.
  useEffect(() => {
    if (!user) return
    const id = setTimeout(() => { void reconcile() }, 2000)
    return () => clearTimeout(id)
  }, [data, user, reconcile])

  // A change made on another device arrives at once.
  useEffect(() => {
    if (!supabase || !user) return
    const ch = supabase.channel(`user_data:${user}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_data', filter: `user_id=eq.${user}` }, () => { void reconcile() })
      .subscribe()
    return () => { void supabase!.removeChannel(ch) }
  }, [user, reconcile])

  const value = useMemo<Sync>(() => ({ state, lastSync, syncNow: reconcile }), [state, lastSync, reconcile])
  return createElement(Ctx.Provider, { value }, children)
}

export const useSync = () => useContext(Ctx)
