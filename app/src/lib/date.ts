import type { CalendarMode, Habit } from '../types'
import { getLang, num, t } from './i18n'

const DAY = 86_400_000

export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const today = () => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export const diffDays = (a: Date, b: Date) => Math.round((a.getTime() - b.getTime()) / DAY)

type Cal = 'persian' | 'gregory'
const calOf = (mode: CalendarMode): Cal => (mode === 'gregorian' ? 'gregory' : 'persian')

const partsFmt: Record<Cal, Intl.DateTimeFormat> = {
  persian: new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }),
  gregory: new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }),
}

/** Year / month / day of a date in the given calendar. */
export function ymd(d: Date, cal: Cal) {
  const p = partsFmt[cal].formatToParts(d)
  const get = (x: string) => Number(p.find((v) => v.type === x)?.value)
  return { y: get('year'), m: get('month'), d: get('day') }
}

const locale = () => (getLang() === 'fa' ? 'fa-IR' : 'en-US')
const fmt = (cal: Cal, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${locale()}-u-ca-${cal}`, opts)

export const dayNum = (d: Date, mode: CalendarMode) => num(ymd(d, calOf(mode)).d)
export const gregDayNum = (d: Date) => num(d.getDate())

export const weekdayShort = (d: Date) => fmt('gregory', { weekday: 'short' }).format(d)

/** Builds "day month year" explicitly; Intl's ordering for fa-IR varies between browsers. */
function dayMonthYear(d: Date, cal: Cal) {
  const p = fmt(cal, { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d)
  const get = (x: string) => p.find((v) => v.type === x)?.value ?? ''
  return getLang() === 'fa'
    ? `${get('day')} ${get('month')} ${get('year')}`
    : `${get('month')} ${get('day')}, ${get('year')}`
}

export function longDate(d: Date, mode: CalendarMode) {
  const wd = fmt('gregory', { weekday: 'long' }).format(d)
  const main = `${wd}${getLang() === 'fa' ? ' ' : ', '}${dayMonthYear(d, calOf(mode))}`
  if (mode !== 'both') return main
  return `${main} · ${dayMonthYear(d, 'gregory')}`
}

/** Parts for the Today header: weekday, "11 Azar" style title, and the other calendar when mode is 'both'. */
export function headerDate(d: Date, mode: CalendarMode) {
  const dm = (cal: Cal) => {
    const p = fmt(cal, { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d)
    const get = (x: string) => p.find((v) => v.type === x)?.value ?? ''
    return getLang() === 'fa'
      ? { main: `${get('day')} ${get('month')}`, year: get('year') }
      : { main: `${get('month')} ${get('day')}`, year: get('year') }
  }
  const first = dm(calOf(mode))
  const other = mode === 'both' ? dm('gregory') : null
  return {
    weekday: fmt('gregory', { weekday: 'long' }).format(d),
    main: first.main,
    year: first.year,
    sub: other ? `${other.main} ${other.year}` : null,
  }
}

/** Short label such as "Mon, 12 Azar" in the chosen calendar (the first calendar when 'both'). */
export function shortDate(d: Date, mode: CalendarMode) {
  const p = fmt(calOf(mode), { day: 'numeric', month: 'long' }).formatToParts(d)
  const get = (x: string) => p.find((v) => v.type === x)?.value ?? ''
  const wd = fmt('gregory', { weekday: 'short' }).format(d)
  return getLang() === 'fa' ? `${wd} ${get('day')} ${get('month')}` : `${wd}, ${get('month')} ${get('day')}`
}

export function monthLabel(d: Date, mode: CalendarMode) {
  const p = fmt(calOf(mode), { month: 'long', year: 'numeric' }).formatToParts(d)
  const get = (x: string) => p.find((v) => v.type === x)?.value ?? ''
  return `${get('month')} ${get('year')}`
}

/** All days of the month containing `d`, in the chosen calendar. */
export function monthDays(d: Date, mode: CalendarMode) {
  const cal = calOf(mode)
  const first = addDays(d, -(ymd(d, cal).d - 1))
  const m = ymd(first, cal).m
  const days: Date[] = []
  for (let x = first; ymd(x, cal).m === m; x = addDays(x, 1)) days.push(x)
  return days
}

/** Column index in a Saturday-first week. */
export const satIndex = (d: Date) => (d.getDay() + 1) % 7
export const weekHeaders = () =>
  getLang() === 'fa' ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr']

/** Due by the repeat rule alone, before rest days and one-off skips. */
function scheduledOn(h: Habit, d: Date) {
  const start = fromKey(h.startDate)
  if (diffDays(d, start) < 0) return false
  const s = h.schedule
  if (s.type === 'daily') return true
  if (s.type === 'interval') return diffDays(d, start) % Math.max(1, s.everyDays ?? 1) === 0
  return (s.weekdays ?? []).includes(d.getDay())
}

/** Why a normally scheduled day is off: a weekly rest day or a one-off skip. */
export function restReason(h: Habit, d: Date): 'rest' | 'skip' | null {
  if (!scheduledOn(h, d)) return null
  if (h.skips?.includes(toKey(d))) return 'skip'
  if (h.schedule.type !== 'weekdays' && h.schedule.restDays?.includes(d.getDay())) return 'rest'
  return null
}

export function isDue(h: Habit, d: Date) {
  return scheduledOn(h, d) && !restReason(h, d)
}

/** Weekday name for a JS weekday number (0 = Sunday). 2023-01-01 was a Sunday. */
export const weekdayName = (n: number, style: 'long' | 'narrow' = 'long') =>
  fmt('gregory', { weekday: style }).format(new Date(2023, 0, 1 + n))

export function scheduleLabel(h: Habit) {
  const s = h.schedule
  let base = t('sEveryDay')
  if (s.type === 'interval' && (s.everyDays ?? 1) > 1) base = t('sEveryN', { n: s.everyDays ?? 1 })
  if (s.type === 'weekdays') {
    const w = s.weekdays ?? []
    base = w.length === 1 ? t('sWeeklyOn', { d: weekdayName(w[0]) }) : w.length === 7 ? t('sEveryDay') : t('sWeeklyN', { n: w.length })
  }
  if (s.timesPerDay > 1) base = `${base} · ${t('sTimes', { n: s.timesPerDay })}`
  const rest = s.type !== 'weekdays' ? s.restDays ?? [] : []
  if (rest.length) base = `${base} · ${t('restOn', { d: [...rest].sort((a, b) => ((a + 1) % 7) - ((b + 1) % 7)).map((n) => weekdayName(n)).join(getLang() === 'fa' ? '، ' : ', ') })}`
  return base
}
