import { useEffect, useRef, useState } from 'react'
import { digits } from './lib/i18n'

const ITEM_H = 36
const VISIBLE = 5
const pad = (n: number) => String(n).padStart(2, '0')

/** One scroll-snap wheel column. Reports the centered value once scrolling settles. */
function Wheel({ values, value, onChange, label }: { values: number[]; value: number; onChange: (v: number) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [live, setLive] = useState(value)

  // Keep the wheel on the current value when it changes from outside (and on mount).
  useEffect(() => {
    const el = ref.current
    const i = values.indexOf(value)
    if (el && i >= 0 && Math.round(el.scrollTop / ITEM_H) !== i) el.scrollTop = i * ITEM_H
    setLive(value)
  }, [value, values])

  const onScroll = () => {
    const el = ref.current
    if (!el) return
    const i = Math.min(values.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_H)))
    setLive(values[i])
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => values[i] !== value && onChange(values[i]), 120)
  }

  return (
    <div className="tp-wheel" ref={ref} onScroll={onScroll} role="listbox" aria-label={label}
      style={{ height: ITEM_H * VISIBLE, paddingBlock: ITEM_H * Math.floor(VISIBLE / 2) }}>
      {values.map((v, i) => (
        <button key={v} type="button" role="option" aria-selected={v === live}
          className={`tp-item ${v === live ? 'on' : ''}`} style={{ height: ITEM_H }}
          onClick={() => ref.current?.scrollTo({ top: i * ITEM_H, behavior: 'smooth' })}>
          {digits(pad(v))}
        </button>
      ))}
    </div>
  )
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const STEP_MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)

/** Hour and minute wheels (24-hour, 5-minute steps). `value` and `onChange` use "HH:MM". */
export function TimePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value.split(':').map(Number)
  // Both wheels may settle in the same tick; build each change on the latest value, not this render's.
  const latest = useRef(value)
  latest.current = value
  const set = (part: 0 | 1, n: number) => {
    const p = latest.current.split(':')
    p[part] = pad(n)
    latest.current = p.join(':')
    onChange(latest.current)
  }
  // Keep an off-step minute (for example from older data) selectable.
  const minutes = STEP_MINUTES.includes(m) ? STEP_MINUTES : [...STEP_MINUTES, m].sort((a, b) => a - b)
  return (
    <div className="tp" dir="ltr">
      <div className="tp-band" style={{ height: ITEM_H, top: ITEM_H * Math.floor(VISIBLE / 2) }} />
      <Wheel values={HOURS} value={h} label="hour" onChange={(nh) => set(0, nh)} />
      <span className="tp-colon">:</span>
      <Wheel values={minutes} value={m} label="minute" onChange={(nm) => set(1, nm)} />
    </div>
  )
}
