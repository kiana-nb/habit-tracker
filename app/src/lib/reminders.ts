import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { AppData, Habit } from '../types'
import { addDays, isDue, toKey, today } from './date'
import { digits, t } from './i18n'
import { isDoneOn, occursOn } from './reminderItems'

const FIRED_KEY = 'habit-tracker:fired'
/** A reminder still fires if the app was opened up to this many minutes late. */
const GRACE_MIN = 30

export type NotifState = 'unsupported' | 'default' | 'granted' | 'denied'

/** True inside the Android app; reminders then go through the system's scheduled notifications. */
const native = Capacitor.isNativePlatform()
let nativePerm: NotifState = 'default'
/** Latest data, so reminders can be scheduled as soon as permission is granted. */
let lastData: AppData | null = null

const fromNative = (p: string): NotifState => (p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'default')

export const notifState = (): NotifState =>
  native ? nativePerm : 'Notification' in window ? Notification.permission : 'unsupported'

export function registerServiceWorker() {
  if (native) return
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
}

async function show(title: string, body: string, tag: string) {
  if (native) {
    await LocalNotifications.schedule({ notifications: [{ id: idOf(tag), title, body, schedule: { at: new Date(Date.now() + 1000) } }] })
    return
  }
  const opts: NotificationOptions = { body, tag, icon: '/icon-192.png', badge: '/icon-192.png' }
  // Android Chrome only allows notifications through a service worker.
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  if (reg) return reg.showNotification(title, opts)
  new Notification(title, opts)
}

export async function requestPermission(): Promise<NotifState> {
  if (native) {
    nativePerm = fromNative((await LocalNotifications.requestPermissions()).display)
    if (lastData) void scheduleNative(lastData)
    return nativePerm
  }
  if (!('Notification' in window)) return 'unsupported'
  return Notification.requestPermission()
}

export const sendTest = () => show(t('appTitle'), t('notifTestBody'), 'test')

const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function loadFired(): Record<string, true> {
  try { return JSON.parse(localStorage.getItem(FIRED_KEY) ?? '{}') } catch { return {} }
}

/** Fires due reminders for habits that are scheduled today and not yet done. */
function tick(data: AppData) {
  if (notifState() !== 'granted') return
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const dayKey = toKey(today())
  const fired = loadFired()
  let changed = false
  for (const h of data.habits) {
    if (!isDue(h, today())) continue
    if ((data.checkIns[h.id]?.[dayKey] ?? 0) >= h.schedule.timesPerDay) continue
    for (const r of h.reminders) {
      const key = `${h.id}|${dayKey}|${r}`
      const diff = nowMin - minutesOf(r)
      if (fired[key] || diff < 0 || diff > GRACE_MIN) continue
      fired[key] = true
      changed = true
      void show(t('notifTitle', { name: h.name }), t('notifBody'), key)
    }
  }
  // Standalone reminders.
  for (const r of data.reminders ?? []) {
    if (!r.time || !occursOn(r, today()) || isDoneOn(r, today())) continue
    const key = `rem:${r.id}|${dayKey}|${r.time}`
    const diff = nowMin - minutesOf(r.time)
    if (fired[key] || diff < 0 || diff > GRACE_MIN) continue
    fired[key] = true
    changed = true
    void show(r.title, r.note || t('remNotifBody'), key)
  }
  if (changed) {
    // Keep only today's entries so the store doesn't grow forever.
    const kept = Object.fromEntries(Object.entries(fired).filter(([k]) => k.includes(`|${dayKey}|`)))
    localStorage.setItem(FIRED_KEY, JSON.stringify(kept))
  }
}

/** Stable positive 31-bit id for a notification key. */
function idOf(key: string) {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0
  return Math.abs(h) % 2_000_000_000 || 1
}

const DAYS_AHEAD = 7

/**
 * Android app: replaces all pending notifications with the reminders of the next week,
 * so they fire even when the app is closed. Habits already done today are skipped.
 */
async function scheduleNative(data: AppData) {
  lastData = data
  if (nativePerm !== 'granted') return
  const now = Date.now()
  const out: { id: number; title: string; body: string; schedule: { at: Date; allowWhileIdle: boolean } }[] = []
  const at = (d: Date, hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
  }
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = addDays(today(), i)
    const k = toKey(d)
    for (const h of data.habits) {
      if (!isDue(h, d) || (data.checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay) continue
      for (const r of h.reminders) {
        const when = at(d, r)
        if (when.getTime() > now) out.push({ id: idOf(`${h.id}|${k}|${r}`), title: t('notifTitle', { name: h.name }), body: t('notifBody'), schedule: { at: when, allowWhileIdle: true } })
      }
    }
    for (const r of data.reminders ?? []) {
      if (!r.time || !occursOn(r, d) || isDoneOn(r, d)) continue
      const when = at(d, r.time)
      if (when.getTime() > now) out.push({ id: idOf(`rem:${r.id}|${k}|${r.time}`), title: r.title, body: r.note || t('remNotifBody'), schedule: { at: when, allowWhileIdle: true } })
    }
  }
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  // Android keeps at most 500 alarms per app; a week of reminders stays far below that.
  if (out.length) await LocalNotifications.schedule({ notifications: out.slice(0, 400) })
}

/** Checks reminders every 20 seconds and whenever the app comes back to the foreground. */
export function useReminderLoop(data: AppData) {
  useEffect(() => {
    if (!native) return
    const id = window.setTimeout(() => { void scheduleNative(data) }, 800)
    return () => clearTimeout(id)
  }, [data])
  useEffect(() => {
    if (native) return
    tick(data)
    const id = window.setInterval(() => tick(data), 20_000)
    const onVis = () => document.visibilityState === 'visible' && tick(data)
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [data])
}

/** The next reminder still to come today, for display in settings. */
export function nextReminder(data: AppData): { habit: Habit; time: string } | null {
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  let best: { habit: Habit; time: string; m: number } | null = null
  for (const h of data.habits) {
    if (!isDue(h, today())) continue
    for (const r of h.reminders) {
      const m = minutesOf(r)
      if (m > nowMin && (!best || m < best.m)) best = { habit: h, time: r, m }
    }
  }
  for (const r of data.reminders ?? []) {
    if (!r.time || !occursOn(r, today()) || isDoneOn(r, today())) continue
    const m = minutesOf(r.time)
    if (m > nowMin && (!best || m < best.m)) best = { habit: { name: r.title } as Habit, time: r.time, m }
  }
  return best && { habit: best.habit, time: digits(best.time) }
}

export function useNotifState() {
  const [state, setState] = useState<NotifState>(notifState)
  useEffect(() => {
    if (!native) return
    void LocalNotifications.checkPermissions().then((p) => {
      nativePerm = fromNative(p.display)
      setState(nativePerm)
      if (lastData) void scheduleNative(lastData)
    })
  }, [])
  return [state, setState] as const
}
