import { useCallback, useEffect, useState } from 'react'
import type { AppData, Habit, Reminder } from '../types'
import { addDays, diffDays, fromKey, isDue, toKey, today } from './date'
import { getLang, t } from './i18n'
import { spriteId } from './icons'

const KEY = 'habit-tracker:v1'
const DEFAULT_SETTINGS: AppData['settings'] = { calendar: 'jalali', lang: 'fa', homeView: '4d', theme: 'system' }

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function seed(): AppData {
  const t0 = today()
  const start = toKey(addDays(t0, -40))
  const mk = (h: Omit<Habit, 'id' | 'startDate' | 'createdAt' | 'reminders' | 'note'> & Partial<Habit>): Habit => ({
    id: uid(),
    startDate: start,
    createdAt: Date.now(),
    reminders: [],
    note: '',
    ...h,
  })
  const habits: Habit[] = [
    mk({ name: t('seedMeditate'), icon: spriteId('meditate'), color: '#d4919c', schedule: { type: 'daily', timesPerDay: 2 }, reminders: ['07:30', '22:00'], note: t('seedMorningNight') }),
    mk({ name: t('seedSkin'), icon: spriteId('skincare'), color: '#6fa3a0', schedule: { type: 'daily', timesPerDay: 2 }, reminders: ['08:00', '22:30'], note: t('seedMorningNight') }),
    mk({ name: t('seedTeeth'), icon: spriteId('toothbrush'), color: '#7f9cc2', schedule: { type: 'daily', timesPerDay: 3 }, reminders: ['08:00', '14:30', '23:00'] }),
    mk({ name: t('seedJournal'), icon: spriteId('journal'), color: '#c9a85c', schedule: { type: 'daily', timesPerDay: 1 }, reminders: ['22:15'], note: t('seedJournalNote') }),
    mk({ name: t('seedLearn'), icon: spriteId('laptop'), color: '#a092c4', schedule: { type: 'daily', timesPerDay: 1 }, reminders: ['18:00'], note: t('seedLearnNote') }),
  ]
  const checkIns: AppData['checkIns'] = {}
  for (const h of habits) {
    checkIns[h.id] = {}
    for (let i = 1; i <= 40; i++) {
      const d = addDays(t0, -i)
      if (isDue(h, d) && Math.random() < 0.72)
        checkIns[h.id][toKey(d)] = Math.random() < 0.85 ? h.schedule.timesPerDay : 1
    }
  }
  const reminders: Reminder[] = [
    { id: uid(), title: t('seedRem1'), note: '', date: toKey(addDays(t0, 1)), time: '10:00', repeat: 'none', createdAt: Date.now() },
    { id: uid(), title: t('seedRem2'), note: t('seedRem2Note'), date: toKey(addDays(t0, -2)), time: '20:30', repeat: 'weekly', createdAt: Date.now() },
  ]
  return { version: 1, habits, checkIns, reminders, settings: { ...DEFAULT_SETTINGS, lang: getLang() } }
}

/** Seeded habits were first named in Persian; their titles are now English in both languages. */
const SEED_RENAMES: Record<string, string> = {
  "مدیتیشن": "Meditation", "اسکین‌کر": "Skin care", "مسواک زدن": "Brush teeth", "ژورنال‌نویسی": "Journaling", "یادگیری در LinkedIn Learning": "LinkedIn Learning",
}

/** Earlier bright habit colours, mapped to the muted palette that matches the sage accent. */
const COLOR_RENAMES: Record<string, string> = {"#5fb35a": "#8fae84", "#3fb59a": "#6fa3a0", "#5aa9e6": "#7f9cc2", "#9b7fe0": "#a092c4", "#ee8fa8": "#d4919c", "#f08c5a": "#d39b76", "#e8b931": "#c9a85c", "#7a9b3b": "#9a958c"}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw) as AppData
      const habits = d.habits.map((h) => ({ ...h, name: SEED_RENAMES[h.name] ?? h.name, color: COLOR_RENAMES[h.color.toLowerCase()] ?? h.color }))
      return { ...d, habits, reminders: d.reminders ?? [], settings: { ...DEFAULT_SETTINGS, ...(d.settings as Partial<AppData['settings']>) } }
    }
  } catch {
    /* fall through to seed data */
  }
  return seed()
}

export function useStore() {
  const [data, setData] = useState<AppData>(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(data))
  }, [data])

  const upsertHabit = useCallback((h: Partial<Habit> & Pick<Habit, 'name'>) => {
    setData((d) => {
      if (h.id) return { ...d, habits: d.habits.map((x) => (x.id === h.id ? { ...x, ...h } as Habit : x)) }
      const full: Habit = {
        icon: spriteId('plant'), color: '#8fae84', schedule: { type: 'daily', timesPerDay: 1 },
        note: '', reminders: [], startDate: toKey(today()), ...h, id: uid(), createdAt: Date.now(),
      }
      return { ...d, habits: [...d.habits, full] }
    })
  }, [])

  const deleteHabit = useCallback((id: string) => {
    setData((d) => {
      const checkIns = { ...d.checkIns }
      delete checkIns[id]
      return { ...d, habits: d.habits.filter((h) => h.id !== id), checkIns }
    })
  }, [])

  /** Cycles the count for a day: 0 → 1 → … → timesPerDay → 0. */
  const cycle = useCallback((h: Habit, key: string) => {
    setData((d) => {
      const cur = d.checkIns[h.id]?.[key] ?? 0
      const next = (cur + 1) % (h.schedule.timesPerDay + 1)
      const forHabit = { ...(d.checkIns[h.id] ?? {}) }
      if (next === 0) delete forHabit[key]
      else forHabit[key] = next
      return { ...d, checkIns: { ...d.checkIns, [h.id]: forHabit } }
    })
  }, [])

  const setSettings = useCallback((s: Partial<AppData['settings']>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...s } }))
  }, [])

  /** Saves a new manual order; `ids` is the full list in display order. */
  const reorder = useCallback((ids: string[]) => {
    setData((d) => ({ ...d, habits: d.habits.map((h) => ({ ...h, order: ids.indexOf(h.id) })) }))
  }, [])

  const upsertReminder = useCallback((r: Partial<Reminder> & Pick<Reminder, 'title' | 'date' | 'time' | 'repeat'>) => {
    setData((d) => {
      if (r.id) return { ...d, reminders: d.reminders.map((x) => (x.id === r.id ? { ...x, ...r } as Reminder : x)) }
      const full: Reminder = { note: '', ...r, id: uid(), createdAt: Date.now() }
      return { ...d, reminders: [...d.reminders, full] }
    })
  }, [])

  const deleteReminder = useCallback((id: string) => {
    setData((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) }))
  }, [])

  /** Toggles done: the whole reminder if one-off, otherwise just the occurrence on dayKey. */
  const toggleReminder = useCallback((id: string, dayKey: string) => {
    setData((d) => ({
      ...d,
      reminders: d.reminders.map((r) => {
        if (r.id !== id) return r
        if (r.repeat === 'none') return { ...r, done: !r.done }
        const set = new Set(r.doneDates ?? [])
        if (set.has(dayKey)) set.delete(dayKey); else set.add(dayKey)
        return { ...r, doneDates: [...set] }
      }),
    }))
  }, [])

  const replaceAll = useCallback((next: AppData) => setData(next), [])
  const resetDemo = useCallback(() => setData(seed()), [])

  return { data, upsertHabit, deleteHabit, cycle, setSettings, reorder, upsertReminder, deleteReminder, toggleReminder, replaceAll, resetDemo }
}

/** Manual order when set, otherwise priority, then creation time. New habits go last. */
export function sortHabits(habits: Habit[]) {
  const key = (h: Habit) => h.order ?? Number.MAX_SAFE_INTEGER
  return [...habits].sort((a, b) => key(a) - key(b) || (a.priority ?? 5) - (b.priority ?? 5) || a.createdAt - b.createdAt)
}

export function stats(h: Habit, counts: Record<string, number> = {}) {
  const t = today()
  const start = fromKey(h.startDate)
  const done = (d: Date) => (counts[toKey(d)] ?? 0) >= h.schedule.timesPerDay
  let current = 0
  let best = 0
  let run = 0
  let due = 0
  let hit = 0
  const span = diffDays(t, start)
  for (let i = span; i >= 0; i--) {
    const d = addDays(t, -i)
    if (!isDue(h, d)) continue
    if (i <= 30) {
      due++
      if (done(d)) hit++
    }
    if (done(d)) {
      run++
      best = Math.max(best, run)
    } else if (i !== 0) run = 0
  }
  current = run
  return { current, best, rate: due ? Math.round((hit / due) * 100) : 0 }
}

export function exportJSON(data: AppData) {
  const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `habits-backup-${toKey(today())}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

export function exportCSV(data: AppData) {
  const rows = [['habit', 'date', 'count', 'target']]
  for (const h of data.habits)
    for (const [k, v] of Object.entries(data.checkIns[h.id] ?? {})) rows.push([h.name, k, String(v), String(h.schedule.timesPerDay)])
  const csv = '﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `habits-${toKey(today())}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export function parseImport(text: string): AppData {
  const j = JSON.parse(text)
  if (!Array.isArray(j.habits) || typeof j.checkIns !== 'object') throw new Error('invalid backup file')
  return { version: 1, habits: j.habits, checkIns: j.checkIns, reminders: Array.isArray(j.reminders) ? j.reminders : [], settings: { ...DEFAULT_SETTINGS, ...(j.settings as Partial<AppData['settings']>) } }
}
