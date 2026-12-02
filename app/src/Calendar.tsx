import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, NotebookPen, Plus } from './lib/ui-icons'
import type { Reminder } from './types'
import { addDays, dayNum, diffDays, fromKey, gregDayNum, isDue, longDate, monthDays, monthLabel, restReason, satIndex, toKey, today, weekHeaders } from './lib/date'
import { isRtl, num, t } from './lib/i18n'
import { isDoneOn, minutesOf, occursOn } from './lib/reminderItems'
import { sortHabits, type useStore } from './lib/store'
import { Badge, DayCell, moodEmoji } from './parts'
import { TaskRow } from './Reminders'

type Store = ReturnType<typeof useStore>

/**
 * Month calendar. Each day shows its reminders as small bars and how much of the day's habits were done.
 * Tapping a day shows that day's plan below; tapping the selected day again opens "add for this day".
 */
export function CalendarScreen({ store, selected, onSelect, onAddFor, onOpenHabit, onEditReminder, onOpenJournal }: {
  store: Store
  selected: string
  onSelect: (key: string) => void
  onAddFor: (key: string) => void
  onOpenHabit: (id: string) => void
  onEditReminder: (r: Reminder) => void
  onOpenJournal: (key: string) => void
}) {
  const { habits, reminders, checkIns, settings, journal, categories } = store.data
  const cal = settings.calendar
  const tday = today()
  const tKey = toKey(tday)
  const [anchor, setAnchor] = useState(() => fromKey(selected))
  const days = useMemo(() => monthDays(anchor, cal), [anchor, cal])
  const lead = satIndex(days[0])
  const rtl = isRtl()
  const Prev = rtl ? ChevronRight : ChevronLeft
  const Next = rtl ? ChevronLeft : ChevronRight
  const sorted = useMemo(() => sortHabits(habits), [habits])

  const remindersOn = (d: Date) => reminders.filter((r) => occursOn(r, d)).sort((a, b) => minutesOf(a.time) - minutesOf(b.time))
  /** Share of the day's scheduled habits that were completed, or null for future days / nothing due. */
  const progress = (d: Date) => {
    if (diffDays(d, tday) > 0) return null
    const due = habits.filter((h) => isDue(h, d))
    if (!due.length) return null
    const k = toKey(d)
    return due.filter((h) => (checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay).length / due.length
  }

  const sel = fromKey(selected)
  const selRems = remindersOn(sel)
  // Rest days stay listed (with a moon) so a rest can be seen and undone.
  const selHabits = sorted.filter((h) => isDue(h, sel) || restReason(h, sel))
  const canCheck = diffDays(sel, tday) <= 0
  const goToday = () => { setAnchor(tday); onSelect(tKey) }

  return (
    <main className="screen">
      <header className="plain-head cal-head">
        <h1>{monthLabel(days[0], cal)}</h1>
        <div className="cal-nav">
          <button className="icon-btn" onClick={() => setAnchor(addDays(days[0], -1))} aria-label="previous month"><Prev size={18} /></button>
          <button className="chip" onClick={goToday}>{t('today')}</button>
          <button className="icon-btn" onClick={() => setAnchor(addDays(days[days.length - 1], 1))} aria-label="next month"><Next size={18} /></button>
        </div>
      </header>

      <section className="card cal-card">
        <div className="cal-grid">
          {weekHeaders().map((w) => <small key={w} className="cal-wd">{w}</small>)}
          {Array.from({ length: lead }, (_, i) => <span key={'e' + i} />)}
          {days.map((d) => {
            const k = toKey(d)
            const rems = remindersOn(d)
            const p = progress(d)
            return (
              <button key={k}
                className={`cal-day ${k === selected ? 'sel' : ''} ${k === tKey ? 'today' : ''} ${d.getDay() === 5 ? 'fri' : ''}`}
                onClick={() => (k === selected ? onAddFor(k) : onSelect(k))}>
                <span className="cal-num">{dayNum(d, cal)}{cal === 'both' && <em>{gregDayNum(d)}</em>}</span>
                {rems.slice(0, 2).map((r) => (
                  <span key={r.id} className={`cal-ev ${isDoneOn(r, d) ? 'done' : ''}`}>{r.title}</span>
                ))}
                {rems.length > 2 && <span className="cal-more">+{num(rems.length - 2)}</span>}
                {journal[k] && <span className="cal-jr" aria-hidden><NotebookPen size={9} /></span>}
                {p !== null && <span className="cal-prog"><i style={{ width: `${Math.round(p * 100)}%` }} /></span>}
              </button>
            )
          })}
        </div>
      </section>

      <section className="agenda">
        <div className="agenda-head">
          <b>{longDate(sel, cal)}</b>
          <button className="chip sel" onClick={() => onAddFor(selected)}><Plus size={14} />{t('add')}</button>
        </div>

        {canCheck && (
          <button className={`journal-row ${journal[selected] ? 'has-text' : ''}`} onClick={() => onOpenJournal(selected)}>
            <span className="journal-ico"><NotebookPen size={17} /></span>
            <span className="journal-body">
              <b>{t('journal')}{journal[selected]?.mood && <em>{moodEmoji(journal[selected].mood)}</em>}</b>
              <span dir="auto">{journal[selected]?.text.trim() || t('journalPrompt')}</span>
            </span>
          </button>
        )}

        {!selRems.length && !selHabits.length && (
          <button className="empty small" onClick={() => onAddFor(selected)}>{t('dayEmpty')}</button>
        )}

        {selRems.length > 0 && <h2 className="agenda-h">{t('remTab')}</h2>}
        {selRems.map((r) => (
          <TaskRow key={r.id} r={r} day={sel} categories={categories}
            onToggle={() => store.toggleReminder(r.id, selected)} onEdit={() => onEditReminder(r)} />
        ))}

        {selHabits.length > 0 && <h2 className="agenda-h">{t('habitsH')}</h2>}
        {selHabits.map((h) => (
          <article key={h.id} className="agenda-habit">
            <button className="agenda-habit-body" onClick={() => onOpenHabit(h.id)}>
              <Badge habit={h} />
              <b>{h.name}</b>
            </button>
            {canCheck
              ? <DayCell habit={h} date={sel} count={checkIns[h.id]?.[selected] ?? 0} isToday={selected === tKey} onTap={() => store.cycle(h, selected)} />
              : <span className="cell na">·</span>}
          </article>
        ))}
      </section>
      <div style={{ height: 110 }} />
    </main>
  )
}
