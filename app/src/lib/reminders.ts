import { useEffect, useState } from 'react'
import type { AppData, Habit } from '../types'
import { isDue, toKey, today } from './date'
import { digits, t } from './i18n'
import { isDoneOn, occursOn } from './reminderItems'

const FIRED_KEY = 'habit-tracker:fired'
/** A reminder still fires if the app was opened up to this many minutes late. */
const GRACE_MIN = 30

export type NotifState = 'unsupported' | 'default' | 'granted' | 'denied'

export const notifState = (): NotifState => ('Notification' in window ? Notification.permission : 'unsupported')

export function registerServiceWorker() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
}

async function show(title: string, body: string, tag: string) {
  const opts: NotificationOptions = { body, tag, icon: '/icon-192.png', badge: '/icon-192.png' }
  // Android Chrome only allows notifications through a service worker.
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  if (reg) return reg.showNotification(title, opts)
  new Notification(title, opts)
}

export async function requestPermission(): Promise<NotifState> {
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

/** Checks reminders every 20 seconds and whenever the app comes back to the foreground. */
export function useReminderLoop(data: AppData) {
  useEffect(() => {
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
  return [state, setState] as const
}
