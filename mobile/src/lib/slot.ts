import { digits, t } from './i18n'

const pad = (n: number) => String(n).padStart(2, '0')

/** Minutes since midnight for an HH:mm time. */
export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
/** HH:mm for a number of minutes, wrapping past midnight. */
export const fromMin = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`
}
/** When a slot that starts at `start` and lasts `duration` minutes ends. */
export const endOf = (start: string, duration?: number) => fromMin(toMin(start) + (duration ?? 0))
/** Minutes from `start` to `end`, going over midnight when the end is earlier. */
export const spanOf = (start: string, end: string) => (toMin(end) - toMin(start) + 1440) % 1440

/** "45 min", "2 h" or "1 h 30 min". */
export function durationText(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return t('minShort', { n: digits(String(m)) })
  return m ? `${t('hourShort', { n: digits(String(h)) })} ${t('minShort', { n: digits(String(m)) })}` : t('hourShort', { n: digits(String(h)) })
}
/** "09:00 – 10:30", or just the start when there is no duration. */
export const slotText = (start: string, duration?: number) => (duration ? `${digits(start)} – ${digits(endOf(start, duration))}` : digits(start))
