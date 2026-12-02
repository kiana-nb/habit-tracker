import type { CSSProperties, ReactNode } from 'react'
import { Check, X } from './lib/ui-icons'
import type { Habit } from './types'
import { isDue } from './lib/date'
import { num, t } from './lib/i18n'
import { HabitIcon } from './lib/icons'

/** One check-in cell: done, partial (count of times per day), missed, still to do, or not scheduled. */
export function DayCell({ habit, date, count, isToday, onTap }: { habit: Habit; date: Date; count: number; isToday: boolean; onTap: () => void }) {
  const target = habit.schedule.timesPerDay
  const due = isDue(habit, date)
  const tcls = isToday ? ' is-today' : ''
  if (!due && count === 0) return <span className={'cell na' + tcls}>·</span>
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
