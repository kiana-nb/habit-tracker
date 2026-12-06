import type { CalendarMode, Habit } from './types'
import { getLang, num, t } from './i18n'
import { toJalali } from './jalali'
import { unitLabel } from './library'

/**
 * Same behaviour as app/src/lib/date.ts, but names come from tables instead of Intl,
 * so Hermes needs no calendar or locale data.
 */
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

/** Year / month / day of a date in the given calendar. */
export function ymd(d: Date, cal: Cal) {
  return cal === 'persian' ? toJalali(d) : { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }
}

const MONTHS: Record<Cal, Record<'fa' | 'en', string[]>> = {
  persian: {
    fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
    en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
  },
  gregory: {
    fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
}
const WEEKDAYS = {
  fa: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
}
const NARROW = { fa: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] }

const monthName = (d: Date, cal: Cal) => MONTHS[cal][getLang()][ymd(d, cal).m - 1]

export const dayNum = (d: Date, mode: CalendarMode) => num(ymd(d, calOf(mode)).d)
export const gregDayNum = (d: Date) => num(d.getDate())

/** Weekday name for a JS weekday number (0 = Sunday). */
export const weekdayName = (n: number, style: 'long' | 'short' | 'narrow' = 'long') => {
  const l = getLang()
  if (style === 'narrow') return NARROW[l][n]
  if (style === 'short' && l === 'en') return WEEKDAYS.en[n].slice(0, 3)
  return WEEKDAYS[l][n]
}
export const weekdayShort = (d: Date) => weekdayName(d.getDay(), 'short')

function dm(d: Date, cal: Cal) {
  const p = ymd(d, cal)
  const m = monthName(d, cal)
  return getLang() === 'fa' ? { main: `${num(p.d)} ${m}`, year: num(p.y) } : { main: `${m} ${p.d}`, year: String(p.y) }
}

function dayMonthYear(d: Date, cal: Cal) {
  const x = dm(d, cal)
  return getLang() === 'fa' ? `${x.main} ${x.year}` : `${x.main}, ${x.year}`
}

export function longDate(d: Date, mode: CalendarMode) {
  const main = `${weekdayName(d.getDay())}${getLang() === 'fa' ? ' ' : ', '}${dayMonthYear(d, calOf(mode))}`
  return mode === 'both' ? `${main} · ${dayMonthYear(d, 'gregory')}` : main
}

export function headerDate(d: Date, mode: CalendarMode) {
  const first = dm(d, calOf(mode))
  const other = mode === 'both' ? dm(d, 'gregory') : null
  return { weekday: weekdayName(d.getDay()), main: first.main, year: first.year, sub: other ? `${other.main} ${other.year}` : null }
}

export function shortDate(d: Date, mode: CalendarMode) {
  const x = dm(d, calOf(mode))
  return getLang() === 'fa' ? `${weekdayShort(d)} ${x.main}` : `${weekdayShort(d)}, ${x.main}`
}

export function monthLabel(d: Date, mode: CalendarMode) {
  const cal = calOf(mode)
  return `${monthName(d, cal)} ${num(ymd(d, cal).y)}`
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

/** Year and month (1 to 12) of a date in the chosen calendar. */
export function yearMonth(d: Date, mode: CalendarMode) {
  const { y, m } = ymd(d, calOf(mode))
  return { y, m }
}

/** Month names of the chosen calendar in the current language. */
export const monthNames = (mode: CalendarMode) => MONTHS[calOf(mode)][getLang()]

/** The first day of month `m` of year `y` in the chosen calendar. */
export function monthStart(y: number, m: number, mode: CalendarMode) {
  const cal = calOf(mode)
  if (cal === 'gregory') return new Date(y, m - 1, 1)
  // Start near the month and walk towards it: the Jalali year begins around 21 March.
  let guess = new Date(y + 621, 2, 21 + Math.round((m - 1) * 30.4))
  for (let i = 0; i < 40; i++) {
    const x = ymd(guess, cal)
    const diff = x.y * 12 + x.m - (y * 12 + m)
    if (diff === 0) return addDays(guess, -(x.d - 1))
    guess = addDays(guess, diff > 0 ? -10 : 10)
  }
  return guess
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
  if (parkedOn(h, d) || !scheduledOn(h, d)) return null
  if (h.skips?.includes(toKey(d))) return 'skip'
  if (h.schedule.type !== 'weekdays' && h.schedule.restDays?.includes(d.getDay())) return 'rest'
  return null
}

export function isDue(h: Habit, d: Date) {
  return !parkedOn(h, d) && scheduledOn(h, d) && !restReason(h, d)
}

const parkedOn = (h: Habit, d: Date) => !!h.later && toKey(d) >= h.later && !(h.startOn && toKey(d) >= h.startOn)

/** Whether the habit is waiting for later right now. */
export const isParked = (h: Habit) => parkedOn(h, today())

/** Takes a habit back from "later"; the parked days become skips so they don't break the streak. */
export function resume(h: Habit): Pick<Habit, 'later' | 'startOn' | 'skips'> {
  const skips = new Set(h.skips ?? [])
  if (h.later) for (let d = fromKey(h.later); toKey(d) < toKey(today()) && !(h.startOn && toKey(d) >= h.startOn); d = addDays(d, 1)) skips.add(toKey(d))
  return { later: undefined, startOn: undefined, skips: [...skips] }
}

export function scheduleLabel(h: Habit) {
  const s = h.schedule
  let base = t('sEveryDay')
  if (s.type === 'interval' && (s.everyDays ?? 1) > 1) base = t('sEveryN', { n: s.everyDays ?? 1 })
  if (s.type === 'weekdays') {
    const w = s.weekdays ?? []
    base = w.length === 1 ? t('sWeeklyOn', { d: weekdayName(w[0]) }) : w.length === 7 ? t('sEveryDay') : t('sWeeklyN', { n: w.length })
  }
  if (h.unit) base = `${base} · ${num(s.timesPerDay)} ${unitLabel(h.unit)}`
  else if (s.timesPerDay > 1) base = `${base} · ${t('sTimes', { n: s.timesPerDay })}`
  const rest = s.type !== 'weekdays' ? s.restDays ?? [] : []
  if (rest.length) base = `${base} · ${t('restOn', { d: [...rest].sort((a, b) => ((a + 1) % 7) - ((b + 1) % 7)).map((n) => weekdayName(n)).join(getLang() === 'fa' ? '، ' : ', ') })}`
  return base
}
