import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from './lib/ui-icons'
import type { CalendarMode } from './types'
import { addDays, dayNum, fromKey, gregDayNum, monthDays, monthLabel, satIndex, toKey, today, weekHeaders } from './lib/date'
import { isRtl } from './lib/i18n'

/**
 * Month-grid date picker that follows the user's calendar setting:
 * Persian (Jalali) months for 'jalali' and 'both' (with small Gregorian numbers in 'both'), Gregorian otherwise.
 */
export function DatePicker({ value, onChange, cal, minDate, maxDate, marks }: {
  value: string
  onChange: (key: string) => void
  cal: CalendarMode
  /** Days before this key are disabled. */
  minDate?: string
  /** Days after this key are disabled. */
  maxDate?: string
  /** Days to mark with a small dot (e.g. days that have a note). */
  marks?: Set<string>
}) {
  const [anchor, setAnchor] = useState(() => fromKey(value))
  const days = useMemo(() => monthDays(anchor, cal), [anchor, cal])
  const lead = satIndex(days[0])
  const tKey = toKey(today())
  const rtl = isRtl()
  const Prev = rtl ? ChevronRight : ChevronLeft
  const Next = rtl ? ChevronLeft : ChevronRight
  const canGoBack = !minDate || toKey(days[0]) > minDate

  return (
    <div className="dp">
      <div className="dp-head">
        <button className="icon-btn ghost" disabled={!canGoBack} onClick={() => setAnchor(addDays(days[0], -1))} aria-label="previous month"><Prev size={18} /></button>
        <b>{monthLabel(days[0], cal)}</b>
        <button className="icon-btn ghost" onClick={() => setAnchor(addDays(days[days.length - 1], 1))} aria-label="next month"><Next size={18} /></button>
      </div>
      <div className="dp-grid">
        {weekHeaders().map((w) => <small key={w}>{w}</small>)}
        {Array.from({ length: lead }, (_, i) => <span key={'e' + i} />)}
        {days.map((d) => {
          const k = toKey(d)
          const disabled = (!!minDate && k < minDate) || (!!maxDate && k > maxDate)
          return (
            <button key={k} disabled={disabled}
              className={`dp-day ${k === value ? 'sel' : ''} ${k === tKey ? 'today' : ''} ${marks?.has(k) ? 'marked' : ''}`}
              onClick={() => onChange(k)}>
              {dayNum(d, cal)}
              {cal === 'both' && <em>{gregDayNum(d)}</em>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
