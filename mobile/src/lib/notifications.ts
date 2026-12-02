import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import type { AppData, Habit } from './types'
import { addDays, isDue, toKey, today } from './date'
import { digits, t } from './i18n'
import { isDoneOn, occursOn } from './reminderItems'

export type NotifState = 'default' | 'granted' | 'denied'
const CHANNEL = 'reminders'
const DAYS_AHEAD = 7

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
})

async function ensureChannel() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH })
}

const toState = (p: Notifications.NotificationPermissionsStatus): NotifState =>
  p.granted ? 'granted' : p.canAskAgain ? 'default' : 'denied'

export async function getNotifState() {
  return toState(await Notifications.getPermissionsAsync())
}

export async function requestPermission() {
  await ensureChannel()
  return toState(await Notifications.requestPermissionsAsync())
}

export async function sendTest() {
  await ensureChannel()
  await Notifications.scheduleNotificationAsync({
    content: { title: t('appTitle'), body: t('notifTestBody') },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: CHANNEL },
  })
}

const at = (d: Date, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
}

/**
 * Replaces all pending notifications with the reminders of the next week (as the web app's
 * scheduleNative does), so they fire even when the app is closed. Habits already done are skipped.
 */
export async function scheduleAll(data: AppData) {
  if ((await getNotifState()) !== 'granted') return
  await ensureChannel()
  const now = Date.now()
  const out: { title: string; body: string; date: Date }[] = []
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = addDays(today(), i)
    const k = toKey(d)
    for (const h of data.habits) {
      if (!isDue(h, d) || (data.checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay) continue
      for (const r of h.reminders) {
        const when = at(d, r)
        if (when.getTime() > now) out.push({ title: t('notifTitle', { name: h.name }), body: t('notifBody'), date: when })
      }
    }
    for (const r of data.reminders ?? []) {
      if (!r.time || !occursOn(r, d) || isDoneOn(r, d)) continue
      const when = at(d, r.time)
      if (when.getTime() > now) out.push({ title: r.title, body: r.note || t('remNotifBody'), date: when })
    }
  }
  await Notifications.cancelAllScheduledNotificationsAsync()
  // Android keeps at most 500 alarms per app; a week of reminders stays far below that.
  for (const n of out.slice(0, 400)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, channelId: CHANNEL },
    })
  }
}

/** Reschedules shortly after the data changes. */
export function useReminderSchedule(data: AppData) {
  useEffect(() => {
    const id = setTimeout(() => { void scheduleAll(data).catch(() => {}) }, 1500)
    return () => clearTimeout(id)
  }, [data])
}

export function useNotifState() {
  const [state, setState] = useState<NotifState>('default')
  useEffect(() => { void getNotifState().then(setState) }, [])
  return [state, setState] as const
}

/** The next reminder still to come today, for display in settings. */
export function nextReminder(data: AppData): { name: string; time: string } | null {
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const mins = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
  let best: { name: string; time: string; m: number } | null = null
  for (const h of data.habits as Habit[]) {
    if (!isDue(h, today())) continue
    for (const r of h.reminders) {
      const m = mins(r)
      if (m > nowMin && (!best || m < best.m)) best = { name: h.name, time: r, m }
    }
  }
  for (const r of data.reminders ?? []) {
    if (!r.time || !occursOn(r, today()) || isDoneOn(r, today())) continue
    const m = mins(r.time)
    if (m > nowMin && (!best || m < best.m)) best = { name: r.title, time: r.time, m }
  }
  return best && { name: best.name, time: digits(best.time) }
}
