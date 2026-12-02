import { useState, type CSSProperties, type ReactNode } from 'react'
import { Check, Moon, Plus, X } from './lib/ui-icons'
import type { Category, Habit, Mood } from './types'
import { isDue, restReason } from './lib/date'
import { num, t } from './lib/i18n'
import { HabitIcon } from './lib/icons'

/**
 * One check-in cell: done, partial (count of times per day), missed, still to do, a rest day, or not scheduled.
 * A rest day can still be tapped to log a check-in anyway.
 */
export function DayCell({ habit, date, count, isToday, onTap }: { habit: Habit; date: Date; count: number; isToday: boolean; onTap: () => void }) {
  const target = habit.schedule.timesPerDay
  const due = isDue(habit, date)
  const tcls = isToday ? ' is-today' : ''
  if (!due && count === 0) {
    if (restReason(habit, date))
      return <button className={'cell rest' + tcls} onClick={onTap} aria-label={t('legendRest')} title={t('legendRest')}><Moon size={13} /></button>
    return <span className={'cell na' + tcls}>·</span>
  }
  let cls = 'cell' + tcls
  let content: ReactNode = null
  let style: CSSProperties = {}
  if (count >= target) {
    cls += ' done'
    content = <Check size={16} strokeWidth={3} />
    style = { background: habit.color }
  } else if (count > 0) {
    cls += ' part'
    content = num(count)
    style = { background: habit.color + '24', color: habit.color, boxShadow: `inset 0 0 0 1.5px ${habit.color}` }
  } else if (!isToday) {
    cls += ' miss'
    content = <X size={13} strokeWidth={2.5} />
  } else cls += ' todo'
  return <button className={cls} style={style} onClick={onTap} aria-label={t('today')}>{content}</button>
}

export function Badge({ habit, big }: { habit: Habit; big?: boolean }) {
  return (
    <span className={`badge ${big ? 'big' : ''}`} style={{ background: habit.color + '30', color: habit.color }}>
      <HabitIcon icon={habit.icon} size={big ? 38 : 21} />
    </span>
  )
}

/** Category chips for a sheet: none, each category, and an inline "new category" field. */
export function CategoryPicker({ categories, value, onChange, onCreate }: {
  categories: Category[]
  value?: string
  onChange: (id: string | undefined) => void
  onCreate: (name: string) => string
}) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const create = () => {
    if (!name.trim()) return
    onChange(onCreate(name.trim()))
    setName('')
    setAdding(false)
  }
  return (
    <div className="chips">
      <button className={`chip ${!value ? 'sel' : ''}`} onClick={() => onChange(undefined)}>{t('noCategory')}</button>
      {categories.map((c) => (
        <button key={c.id} className={`chip ${value === c.id ? 'sel' : ''}`} onClick={() => onChange(c.id)}>
          <i className="cat-dot" style={{ background: c.color }} />{c.name}
        </button>
      ))}
      {adding ? (
        <span className="cat-new">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t('categoryPh')}
            onKeyDown={(e) => { if (e.key === 'Enter') create(); if (e.key === 'Escape') setAdding(false) }} />
          <button className="chip sel" onClick={create} disabled={!name.trim()} aria-label={t('add')}><Check size={14} /></button>
          <button className="chip" onClick={() => setAdding(false)} aria-label="cancel"><X size={14} /></button>
        </span>
      ) : (
        <button className="chip ghost-chip" onClick={() => setAdding(true)}><Plus size={13} />{t('newCategory')}</button>
      )}
    </div>
  )
}

export const MOODS: { v: Mood; e: string }[] = [
  { v: 1, e: '😞' }, { v: 2, e: '😕' }, { v: 3, e: '😐' }, { v: 4, e: '🙂' }, { v: 5, e: '😄' },
]
export const moodEmoji = (m?: Mood) => MOODS.find((x) => x.v === m)?.e
