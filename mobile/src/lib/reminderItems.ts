import type { Reminder } from './types'
import { addDays, diffDays, fromKey, toKey } from './date'
import { num, t } from './i18n'

/** True when the reminder has an occurrence on day `d`. */
export function occursOn(r: Reminder, d: Date) {
  if (!r.date) return false
  const diff = diffDays(d, fromKey(r.date))
  if (diff < 0) return false
  switch (r.repeat) {
    case 'none': return diff === 0
    case 'daily': return true
    case 'weekly': return diff % 7 === 0
    case 'everyN': return diff % Math.max(1, r.everyDays ?? 1) === 0
  }
}

export function isDoneOn(r: Reminder, d: Date) {
  return r.repeat === 'none' ? !!r.done : (r.doneDates ?? []).includes(toKey(d))
}

/** Next occurrence on or after `from` (searching up to a year ahead). */
export function nextOccurrence(r: Reminder, from: Date): Date | null {
  if (!r.date) return null
  if (r.repeat === 'none') {
    const d = fromKey(r.date)
    return diffDays(d, from) >= 0 ? d : null
  }
  for (let i = 0; i < 370; i++) {
    const d = addDays(from, i)
    if (occursOn(r, d)) return d
  }
  return null
}

export function repeatLabel(r: Pick<Reminder, 'repeat' | 'everyDays'>) {
  switch (r.repeat) {
    case 'none': return t('rOnce')
    case 'daily': return t('rDaily')
    case 'weekly': return t('rWeekly')
    case 'everyN': return t('sEveryN', { n: r.everyDays ?? 1 })
  }
}

/** Minutes since midnight; a task with no time sorts after the timed ones. */
export const minutesOf = (hhmm: string) => {
  if (!hhmm) return 24 * 60
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const fmtTime = (hhmm: string) => hhmm.replace(/\d+/g, (x) => x.split('').map((c) => num(c)).join(''))
