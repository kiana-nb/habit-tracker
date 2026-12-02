import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { AppData, Category, Habit, JournalEntry, Lang, LibItem, Reminder } from './types'
import { leaves, progressOf } from './library'
import { addDays, diffDays, fromKey, isDue, toKey, today } from './date'
import { getLang, setLang, t } from './i18n'
import { spriteId } from './icons'

const KEY = 'habit-tracker:v1'
const DEFAULT_SETTINGS: AppData['settings'] = { calendar: 'gregorian', lang: 'en', homeView: '3d', theme: 'system' }

/** Starter categories, named in the given language (the saved one, which may not be applied yet). */
const defaultCategories = (lang: Lang = getLang()): Category[] => {
  const prev = getLang()
  setLang(lang)
  const cats = [
    { id: 'self', name: t('catSelf'), color: '#d4919c' },
    { id: 'growth', name: t('catGrowth'), color: '#a092c4' },
    { id: 'work', name: t('catWork'), color: '#7f9cc2' },
  ]
  setLang(prev)
  return cats
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/** First run: nothing but the default settings. */
function empty(): AppData {
  return { version: 1, habits: [], checkIns: {}, reminders: [], settings: { ...DEFAULT_SETTINGS }, categories: [], journal: {}, items: [], progress: [], notes: {} }
}

/** Optional sample data, loaded on request from settings. */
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
    mk({ name: t('seedMeditate'), icon: spriteId('meditate'), color: '#d4919c', categoryId: 'self', schedule: { type: 'daily', timesPerDay: 2 }, reminders: ['07:30', '22:00'], note: t('seedMorningNight') }),
    mk({ name: t('seedSkin'), icon: spriteId('skincare'), color: '#6fa3a0', categoryId: 'self', schedule: { type: 'daily', timesPerDay: 2 }, reminders: ['08:00', '22:30'], note: t('seedMorningNight') }),
    mk({ name: t('seedTeeth'), icon: spriteId('toothbrush'), color: '#7f9cc2', categoryId: 'self', schedule: { type: 'daily', timesPerDay: 3 }, reminders: ['08:00', '14:30', '23:00'] }),
    mk({ name: t('seedJournal'), icon: spriteId('journal'), color: '#c9a85c', categoryId: 'growth', linkJournal: true, schedule: { type: 'daily', timesPerDay: 1, restDays: [4, 5] }, reminders: ['22:15'], note: t('seedJournalNote') }),
    mk({ name: t('seedLearn'), icon: spriteId('laptop'), color: '#a092c4', categoryId: 'growth', schedule: { type: 'daily', timesPerDay: 1 }, reminders: ['18:00'], note: t('seedLearnNote') }),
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
    { id: uid(), title: t('seedTask'), note: '', date: toKey(t0), time: '', repeat: 'none', categoryId: 'work', createdAt: Date.now() },
  ]
  return { version: 1, habits, checkIns, reminders, settings: { ...DEFAULT_SETTINGS, lang: getLang() }, categories: defaultCategories(), journal: {}, items: [], progress: [], notes: {} }
}

/** Seeded habits were first named in Persian; their titles are now English in both languages. */
const SEED_RENAMES: Record<string, string> = {
  "مدیتیشن": "Meditation", "اسکین‌کر": "Skin care", "مسواک زدن": "Brush teeth", "ژورنال‌نویسی": "Journaling", "یادگیری در LinkedIn Learning": "LinkedIn Learning",
}

/** Earlier bright habit colours, mapped to the muted palette that matches the sage accent. */
const COLOR_RENAMES: Record<string, string> = {"#5fb35a": "#8fae84", "#3fb59a": "#6fa3a0", "#5aa9e6": "#7f9cc2", "#9b7fe0": "#a092c4", "#ee8fa8": "#d4919c", "#f08c5a": "#d39b76", "#e8b931": "#c9a85c", "#7a9b3b": "#9a958c"}

/** The 4-day Today view became a 3-day one, which fits narrow phones. */
function migrateSettings(s: AppData['settings']): AppData['settings'] {
  return (s.homeView as string) === '4d' ? { ...s, homeView: '3d' } : s
}

/** Earlier builds linked one habit and one task per item; now each is a list. */
function migrateItem(x: LibItem): LibItem {
  const old = x as LibItem & { habitId?: string; taskId?: string }
  const { habitId, taskId, ...rest } = old
  return {
    ...rest,
    habitIds: x.habitIds ?? (habitId ? [habitId] : undefined),
    taskIds: x.taskIds ?? (taskId ? [taskId] : undefined),
  }
}

/** Parses saved data and applies the same migrations as the web app. */
export function migrate(raw: string | null): AppData {
  try {
    if (raw) {
      const d = JSON.parse(raw) as AppData
      const habits = d.habits.map((h) => ({
        ...h,
        name: SEED_RENAMES[h.name] ?? h.name,
        color: COLOR_RENAMES[h.color.toLowerCase()] ?? h.color,
        // The journal habit ticks itself when an entry is written, unless the user turned that off.
        linkJournal: h.linkJournal ?? h.icon === spriteId('journal'),
      }))
      return { ...d, habits, reminders: d.reminders ?? [], categories: d.categories ?? defaultCategories(d.settings?.lang), journal: d.journal ?? {}, items: (d.items ?? []).map(migrateItem), progress: d.progress ?? [], notes: d.notes ?? {}, settings: migrateSettings({ ...DEFAULT_SETTINGS, ...(d.settings as Partial<AppData['settings']>) }) }
    }
  } catch {
    /* fall through to seed data */
  }
  return empty()
}

export async function loadData(): Promise<AppData> {
  return migrate(await AsyncStorage.getItem(KEY))
}

export const saveData = (data: AppData) => AsyncStorage.setItem(KEY, JSON.stringify(data))

function useStoreState(initial: AppData) {
  const [data, setData] = useState<AppData>(initial)
  const first = useRef(true)

  // Saves shortly after each change, under the same key and JSON shape as the web app.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const id = setTimeout(() => { void saveData(data) }, 250)
    return () => clearTimeout(id)
  }, [data])

  /** Adds a habit (no id) or updates one; returns the id. */
  const upsertHabit = useCallback((h: Partial<Habit> & Pick<Habit, 'name'>) => {
    const id = h.id ?? uid()
    setData((d) => {
      if (h.id) return { ...d, habits: d.habits.map((x) => (x.id === h.id ? { ...x, ...h } as Habit : x)) }
      const full: Habit = {
        icon: spriteId('plant'), color: '#8fae84', schedule: { type: 'daily', timesPerDay: 1 },
        note: '', reminders: [], startDate: toKey(today()), ...h, id, createdAt: Date.now(),
      }
      return { ...d, habits: [...d.habits, full] }
    })
    return id
  }, [])

  const deleteHabit = useCallback((id: string) => {
    setData((d) => {
      const checkIns = { ...d.checkIns }
      delete checkIns[id]
      const notes = { ...d.notes }
      delete notes[id]
      return { ...d, habits: d.habits.filter((h) => h.id !== id), checkIns, notes, items: d.items.map((x) => (x.habitIds?.includes(id) ? { ...x, habitIds: x.habitIds.filter((k) => k !== id) } : x)) }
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
      // Checking in on a skipped day means it was not a rest day after all.
      const habits = next > 0
        ? d.habits.map((x) => (x.id === h.id && x.skips?.includes(key) ? { ...x, skips: x.skips.filter((k) => k !== key) } : x))
        : d.habits
      return { ...d, habits, checkIns: { ...d.checkIns, [h.id]: forHabit } }
    })
  }, [])

  const setSettings = useCallback((s: Partial<AppData['settings']>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...s } }))
  }, [])

  /** Saves a new manual order; `ids` is the full list in display order. */
  const reorder = useCallback((ids: string[]) => {
    setData((d) => ({ ...d, habits: d.habits.map((h) => ({ ...h, order: ids.indexOf(h.id) })) }))
  }, [])

  /** Adds a task (no id) or updates one; returns the id. */
  const upsertReminder = useCallback((r: Partial<Reminder> & Pick<Reminder, 'title' | 'date' | 'time' | 'repeat'>) => {
    const id = r.id ?? uid()
    setData((d) => {
      if (r.id) return { ...d, reminders: d.reminders.map((x) => (x.id === r.id ? { ...x, ...r } as Reminder : x)) }
      const full: Reminder = { note: '', ...r, id, createdAt: Date.now() }
      return { ...d, reminders: [...d.reminders, full] }
    })
    return id
  }, [])

  const deleteReminder = useCallback((id: string) => {
    setData((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id), items: d.items.map((x) => (x.taskIds?.includes(id) ? { ...x, taskIds: x.taskIds.filter((t) => t !== id) } : x)) }))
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

  /** Marks or unmarks one day as a rest day for a habit (and clears that day's check-ins). */
  const toggleSkip = useCallback((id: string, key: string) => {
    setData((d) => {
      const h = d.habits.find((x) => x.id === id)
      if (!h) return d
      const skipping = !h.skips?.includes(key)
      const skips = skipping ? [...(h.skips ?? []), key] : (h.skips ?? []).filter((k) => k !== key)
      const forHabit = { ...(d.checkIns[id] ?? {}) }
      if (skipping) delete forHabit[key]
      return { ...d, habits: d.habits.map((x) => (x.id === id ? { ...x, skips } : x)), checkIns: { ...d.checkIns, [id]: forHabit } }
    })
  }, [])

  /** Adds a category (no id) or renames / recolours one; returns the id. */
  const upsertCategory = useCallback((c: Partial<Category> & Pick<Category, 'name'>) => {
    const id = c.id ?? uid()
    setData((d) => c.id
      ? { ...d, categories: d.categories.map((x) => (x.id === c.id ? { ...x, ...c } : x)) }
      : { ...d, categories: [...d.categories, { color: '#9a958c', ...c, id }] })
    return id
  }, [])

  /** Removes a category; its habits and tasks become uncategorised. */
  const removeCategory = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      categories: d.categories.filter((c) => c.id !== id),
      habits: d.habits.map((h) => (h.categoryId === id ? { ...h, categoryId: undefined } : h)),
      reminders: d.reminders.map((r) => (r.categoryId === id ? { ...r, categoryId: undefined } : r)),
      items: d.items.map((x) => (x.categoryId === id ? { ...x, categoryId: undefined } : x)),
    }))
  }, [])

  /**
   * Saves the journal entry for a day. A non-empty entry also checks off the habits linked to the
   * journal for that day; an entry with no text and no mood is dropped.
   */
  const saveJournal = useCallback((key: string, entry: Partial<JournalEntry>) => {
    setData((d) => {
      const merged: JournalEntry = { ...(d.journal[key] ?? { text: '' }), ...entry, updatedAt: Date.now() }
      const journal = { ...d.journal }
      if (!merged.text.trim() && !merged.mood) delete journal[key]
      else journal[key] = merged
      let checkIns = d.checkIns
      if (merged.text.trim()) {
        for (const h of d.habits) {
          if (!h.linkJournal) continue
          const cur = checkIns[h.id]?.[key] ?? 0
          if (cur < h.schedule.timesPerDay) checkIns = { ...checkIns, [h.id]: { ...(checkIns[h.id] ?? {}), [key]: h.schedule.timesPerDay } }
        }
      }
      return { ...d, journal, checkIns }
    })
  }, [])

  const clearJournal = useCallback((key: string) => {
    setData((d) => {
      const journal = { ...d.journal }
      delete journal[key]
      return { ...d, journal }
    })
  }, [])

  /** Adds an item (no id) or updates one; returns the id. */
  const upsertItem = useCallback((it: Partial<LibItem> & Pick<LibItem, 'title'>) => {
    const id = it.id ?? uid()
    setData((d) => it.id
      ? { ...d, items: d.items.map((x) => (x.id === it.id ? { ...x, ...it } as LibItem : x)) }
      : { ...d, items: [...d.items, { kind: 'custom', status: 'someday', ...it, id, createdAt: Date.now() } as LibItem] })
    return id
  }, [])

  const deleteItem = useCallback((id: string) => {
    setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== id), progress: d.progress.filter((p) => p.itemId !== id) }))
  }, [])

  /**
   * Logs progress on an item. "add" adds an amount; "set" moves the item to a position (e.g. "I'm on page 120").
   * Starting an item moves it to "doing"; reaching its total marks it done.
   */
  const logProgress = useCallback((itemId: string, mode: 'add' | 'set', value: number, opts: { note?: string; date?: string } = {}) => {
    setData((d) => {
      const item = d.items.find((x) => x.id === itemId)
      if (!item) return d
      const now = progressOf(item, d.progress).done
      const amount = mode === 'set' ? value - now : value
      if (!amount) return d
      const progress = [...d.progress, { id: uid(), itemId, date: opts.date ?? toKey(today()), amount, note: opts.note?.trim() || undefined, at: Date.now() }]
      const after = progressOf(item, progress)
      const finished = after.total !== undefined && after.done >= after.total
      const status = finished ? 'done' : item.status === 'someday' ? 'doing' : item.status
      return { ...d, progress, items: d.items.map((x) => (x.id === itemId ? { ...x, status, doneAt: finished ? Date.now() : x.doneAt } : x)) }
    })
  }, [])

  /** Adds or removes a habit or task link on an item. */
  const toggleLink = useCallback((itemId: string, kind: 'habit' | 'task', id: string, on?: boolean) => {
    setData((d) => ({
      ...d,
      items: d.items.map((x) => {
        if (x.id !== itemId) return x
        const key = kind === 'habit' ? 'habitIds' : 'taskIds'
        const cur = x[key] ?? []
        const want = on ?? !cur.includes(id)
        const next = want ? (cur.includes(id) ? cur : [...cur, id]) : cur.filter((k) => k !== id)
        return { ...x, [key]: next.length ? next : undefined }
      }),
    }))
  }, [])

  const deleteLog = useCallback((id: string) => setData((d) => ({ ...d, progress: d.progress.filter((p) => p.id !== id) })), [])

  /** Replaces an item's parts (ticking steps, adding episodes) and keeps its status in step. */
  const setParts = useCallback((itemId: string, parts: NonNullable<LibItem['parts']>) => {
    setData((d) => ({
      ...d,
      items: d.items.map((x) => {
        if (x.id !== itemId) return x
        const l = leaves(parts)
        const done = l.length > 0 && l.every((p) => p.done)
        const started = l.some((p) => p.done)
        const status = done ? 'done' : started && x.status === 'someday' ? 'doing' : done === false && x.status === 'done' ? 'doing' : x.status
        return { ...x, parts, status, doneAt: done ? x.doneAt ?? Date.now() : undefined }
      }),
    }))
  }, [])

  /** Saves a note for a habit on a day; an empty note removes it. */
  const setNote = useCallback((habitId: string, key: string, text: string) => {
    setData((d) => {
      const forHabit = { ...(d.notes[habitId] ?? {}) }
      if (text.trim()) forHabit[key] = text
      else delete forHabit[key]
      return { ...d, notes: { ...d.notes, [habitId]: forHabit } }
    })
  }, [])

  const replaceAll = useCallback((next: AppData) => setData(next), [])
  const resetDemo = useCallback(() => setData(seed()), [])

  return {
    data, upsertHabit, deleteHabit, cycle, setSettings, reorder, upsertReminder, deleteReminder, toggleReminder,
    toggleSkip, upsertCategory, removeCategory, saveJournal, clearJournal, upsertItem, deleteItem, logProgress, deleteLog, setParts, setNote, toggleLink,
    replaceAll, resetDemo,
  }
}

export type Store = ReturnType<typeof useStoreState>
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ initial, children }: { initial: AppData; children: ReactNode }) {
  const store = useStoreState(initial)
  setLang(store.data.settings.lang)
  return createElement(Ctx.Provider, { value: store }, children)
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside StoreProvider')
  return s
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

export function parseImport(text: string): AppData {
  const j = JSON.parse(text)
  if (!Array.isArray(j.habits) || typeof j.checkIns !== 'object') throw new Error('invalid backup file')
  return { version: 1, habits: j.habits, checkIns: j.checkIns, reminders: Array.isArray(j.reminders) ? j.reminders : [],
    categories: Array.isArray(j.categories) ? j.categories : defaultCategories(j.settings?.lang),
    journal: j.journal && typeof j.journal === 'object' ? j.journal : {},
    items: Array.isArray(j.items) ? j.items : [], progress: Array.isArray(j.progress) ? j.progress : [],
    notes: j.notes && typeof j.notes === 'object' ? j.notes : {},
    settings: { ...DEFAULT_SETTINGS, ...(j.settings as Partial<AppData['settings']>) } }
}
