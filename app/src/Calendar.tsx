import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, NotebookPen, Plus } from './lib/ui-icons'
import type { CalendarMode, Habit, Reminder } from './types'
import { addDays, dayNum, diffDays, fromKey, gregDayNum, isDue, longDate, monthDays, monthLabel, restReason, satIndex, toKey, today, weekdayName, weekHeaders } from './lib/date'
import { getLang, isRtl, num, t } from './lib/i18n'
import { isDoneOn, minutesOf, occursOn } from './lib/reminderItems'
import { sortHabits, type useStore } from './lib/store'
import { Badge, DayCell, moodEmoji } from './parts'
import { HabitIcon } from './lib/icons'
import { TaskRow } from './Reminders'
import { KindMini } from './Library'

type Store = ReturnType<typeof useStore>

/**
 * Month calendar. Each day shows its reminders as small bars and how much of the day's habits were done.
 * Tapping a day shows that day's plan below; tapping the selected day again opens "add for this day".
 */
export function CalendarScreen({ store, selected, onSelect, onAddFor, onOpenHabit, onOpenItem, onEditReminder, onOpenJournal }: {
  onOpenItem: (id: string) => void
  store: Store
  selected: string
  onSelect: (key: string) => void
  onAddFor: (key: string) => void
  onOpenHabit: (id: string) => void
  onEditReminder: (r: Reminder) => void
  onOpenJournal: (key: string) => void
}) {
  const { habits, reminders, checkIns, settings, journal, categories, items, progress: logs, notes } = store.data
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
  const dayLogs = logs.filter((l) => l.date === selected)
  const dueOn = (k: string) => items.filter((i) => i.status === 'someday' && i.dueDate === k)
  const selDue = dueOn(selected)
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
            const due = dueOn(k)
            const shownRems = rems.slice(0, Math.max(0, 2 - due.length))
            const hidden = rems.length + due.length - shownRems.length - Math.min(due.length, 2)
            const p = progress(d)
            return (
              <button key={k}
                className={`cal-day ${k === selected ? 'sel' : ''} ${k === tKey ? 'today' : ''} ${d.getDay() === 5 ? 'fri' : ''}`}
                onClick={() => (k === selected ? onAddFor(k) : onSelect(k))}>
                <span className="cal-num">{dayNum(d, cal)}{cal === 'both' && <em>{gregDayNum(d)}</em>}</span>
                {due.slice(0, 2).map((i) => <span key={i.id} className="cal-ev lib">{i.title}</span>)}
                {shownRems.map((r) => (
                  <span key={r.id} className={`cal-ev ${isDoneOn(r, d) ? 'done' : ''}`}>{r.title}</span>
                ))}
                {hidden > 0 && <span className="cal-more">+{num(hidden)}</span>}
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
              <span className="agenda-habit-text">
                <b>{h.name}</b>
                {notes[h.id]?.[selected] && <small dir="auto">{notes[h.id][selected]}</small>}
              </span>
            </button>
            {canCheck
              ? <DayCell habit={h} date={sel} count={checkIns[h.id]?.[selected] ?? 0} isToday={selected === tKey} onTap={() => store.cycle(h, selected)} />
              : <span className="cell na">·</span>}
          </article>
        ))}

        {(dayLogs.length > 0 || selDue.length > 0) && <h2 className="agenda-h">{t('libTab')}</h2>}
        {selDue.map((it) => (
          <button key={it.id} className="agenda-habit agenda-lib" onClick={() => onOpenItem(it.id)}>
            <KindMini item={it} cats={categories} />
            <span className="agenda-habit-body"><b dir="auto">{it.title}</b><small>{t('libDueOn')}</small></span>
          </button>
        ))}
        {dayLogs.map((l) => {
          const it = items.find((x) => x.id === l.itemId)
          return it && (
            <button key={l.id} className="agenda-habit agenda-lib" onClick={() => onOpenItem(it.id)}>
              <KindMini item={it} cats={categories} />
              <span className="agenda-habit-body"><b dir="auto">{it.title}</b></span>
              <span className="muted small"><bdi dir="ltr">{l.amount > 0 ? '+' : ''}{num(l.amount)}</bdi></span>
            </button>
          )
        })}

        {canCheck && (<>
          <button className={`journal-row ${journal[selected] ? 'has-text' : ''}`} onClick={() => onOpenJournal(selected)}>
            <span className="journal-ico"><NotebookPen size={17} /></span>
            <span className="journal-body">
              <b>{t('journal')}{journal[selected]?.mood && <em>{moodEmoji(journal[selected].mood)}</em>}</b>
              <span dir="auto">{journal[selected]?.text.trim() || t('journalPrompt')}</span>
            </span>
          </button>
        </>)}
      </section>

      <ProgressCard habits={sorted} checkIns={checkIns} cal={cal} anchor={sel} month={days} />
      <div style={{ height: 110 }} />
    </main>
  )
}

type Period = 'week' | 'month' | 'year'
type CheckIns = Record<string, Record<string, number>>

/** Completed / due habit-days over some days, overall and per habit. Future days are left out. */
function tally(habits: Habit[], checkIns: CheckIns, days: Date[]) {
  const tday = today()
  let due = 0, done = 0
  const per = new Map<string, { due: number; done: number }>()
  for (const d of days) {
    if (diffDays(d, tday) > 0) continue
    const k = toKey(d)
    for (const h of habits) {
      if (!isDue(h, d)) continue
      const ok = (checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay
      due++
      if (ok) done++
      const e = per.get(h.id) ?? { due: 0, done: 0 }
      e.due++
      if (ok) e.done++
      per.set(h.id, e)
    }
  }
  return { due, done, per }
}
const ratio = (x: { due: number; done: number }) => (x.due ? x.done / x.due : null)
const pctText = (r: number | null) => (r === null ? '–' : num(Math.round(r * 100)) + '%')

/**
 * Week, month and year progress below the calendar: an overall rate, a bar per day (or month),
 * and each habit's rate. Follows the selected week and the month on screen.
 */
function ProgressCard({ habits, checkIns, cal, anchor, month }: {
  habits: Habit[]
  checkIns: CheckIns
  cal: CalendarMode
  anchor: Date
  month: Date[]
}) {
  const [period, setPeriod] = useState<Period>('week')
  const tday = today()

  // Columns of the bar chart: one per day for week and month, one per month for the year.
  const cols = useMemo(() => {
    if (period === 'week') {
      const start = addDays(anchor, -satIndex(anchor))
      return Array.from({ length: 7 }, (_, i) => {
        const d = addDays(start, i)
        return { key: toKey(d), label: weekdayName(d.getDay(), 'narrow'), days: [d], now: toKey(d) === toKey(tday) }
      })
    }
    if (period === 'month') {
      return month.map((d, i) => ({ key: toKey(d), label: i === 0 || (i + 1) % 5 === 0 ? dayNum(d, cal) : '', days: [d], now: toKey(d) === toKey(tday) }))
    }
    const months: Date[][] = []
    let m = month
    for (let i = 0; i < 12; i++) { months.unshift(m); m = monthDays(addDays(m[0], -1), cal) }
    // Short English month names read well; Persian ones do not, so show every third month in full.
    return months.map((ds, i) => ({
      key: toKey(ds[0]), label: getLang() === 'fa' ? (i % 3 === 2 ? monthLabel(ds[0], cal).split(' ')[0] : '') : monthLabel(ds[0], cal).split(' ')[0].slice(0, 3), days: ds,
      now: ds.some((d) => toKey(d) === toKey(tday)),
    }))
  }, [period, anchor, month, cal]) // eslint-disable-line react-hooks/exhaustive-deps

  const all = cols.flatMap((c) => c.days)
  const total = tally(habits, checkIns, all)
  const overall = ratio(total)
  const bars = cols.map((c) => ({ ...c, r: ratio(tally(habits, checkIns, c.days)) }))
  const rows = habits
    .map((h) => ({ h, r: ratio(total.per.get(h.id) ?? { due: 0, done: 0 }) }))
    .filter((x) => x.r !== null)

  return (
    <section className="prog-card">
      <div className="prog-head">
        <b>{t('prgTitle')}</b>
        <div className="seg mini">
          {(['week', 'month', 'year'] as Period[]).map((p) => (
            <button key={p} className={period === p ? 'on' : ''} onClick={() => setPeriod(p)}>
              {t(p === 'week' ? 'prgWeek' : p === 'month' ? 'prgMonth' : 'prgYear')}
            </button>
          ))}
        </div>
      </div>

      {total.due === 0
        ? <p className="muted small prog-empty">{t('prgEmpty')}</p>
        : (
          <>
            <div className="prog-sum">
              <strong>{pctText(overall)}</strong>
              <span>{t('prgChecks', { a: num(total.done), b: num(total.due) })}</span>
            </div>
            <div className={`prog-bars p-${period}`}>
              {bars.map((c) => (
                <div key={c.key} className={c.now ? 'now' : ''}>
                  <span className="pb"><i style={{ height: c.r === null ? 0 : `${Math.max(c.r, 0.04) * 100}%` }} /></span>
                  <small>{c.label}</small>
                </div>
              ))}
            </div>
            <div className="prog-rows">
              {rows.map(({ h, r }) => (
                <div key={h.id} className="prog-row">
                  <span className="prog-name"><span className="prog-ico" style={{ background: h.color + '30', color: h.color }}><HabitIcon icon={h.icon} size={17} /></span><span>{h.name}</span></span>
                  <span className="prog-line"><i style={{ width: `${(r ?? 0) * 100}%`, background: h.color }} /></span>
                  <span className="prog-pct">{pctText(r)}</span>
                </div>
              ))}
            </div>
          </>
        )}
    </section>
  )
}
