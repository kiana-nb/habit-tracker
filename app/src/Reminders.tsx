import { useState, type ReactNode } from 'react'
import { AlarmClock, Bell, CalendarDays, Check, ChevronDown, ListTodo, Plus, Repeat, X } from './lib/ui-icons'
import type { CalendarMode, Category, Reminder, ReminderRepeat } from './types'
import { addDays, diffDays, fromKey, longDate, shortDate, toKey, today } from './lib/date'
import { DatePicker } from './DatePicker'
import { TimePicker } from './TimePicker'
import { num, t, type TKey } from './lib/i18n'
import { fmtTime, isDoneOn, minutesOf, nextOccurrence, occursOn, repeatLabel } from './lib/reminderItems'
import type { useStore } from './lib/store'
import { CategoryPicker, Disclosure, IconPicker } from './parts'
import { HabitIcon } from './lib/icons'
import { LinkedItems } from './Library'

type Store = ReturnType<typeof useStore>

function relDate(d: Date, cal: CalendarMode) {
  const diff = diffDays(d, today())
  if (diff === 0) return t('dToday')
  if (diff === 1) return t('dTomorrow')
  return shortDate(d, cal)
}

const byTime = (a: Reminder, b: Reminder) => minutesOf(a.time) - minutesOf(b.time)

/** One task row, laid out like a habit row: icon tile, title and details, time, then the check. */
export function TaskRow({ r, day, label, categories, linked, onToggle, onEdit }: {
  r: Reminder
  day: Date
  label?: string
  categories: Category[]
  /** Library items linked to this task, shown as small tags. */
  linked?: ReactNode
  onToggle: () => void
  onEdit: () => void
}) {
  const isDone = isDoneOn(r, day)
  const canCheck = diffDays(day, today()) <= 0
  const isToday = diffDays(day, today()) === 0
  const cat = categories.find((c) => c.id === r.categoryId)
  return (
    <article className={`rem ${isDone ? 'done' : ''}`}>
      <button className="rem-main" onClick={onEdit}>
        <span className="badge rem-tile" style={cat ? { background: cat.color + '30', color: cat.color } : undefined}>
          {r.icon ? <HabitIcon icon={r.icon} size={21} /> : <ListTodo size={18} />}
        </span>
        <span className="rem-body">
          <b>{r.title}</b>
          {r.note && <span className="rem-note">{r.note}</span>}
          {(cat || r.repeat !== 'none' || label || linked) && (
            <span className="rem-meta">
              {cat && <span className="cat-tag"><i className="cat-dot" style={{ background: cat.color }} />{cat.name}</span>}
              {r.repeat !== 'none' && <><Repeat size={12} />{repeatLabel(r)}</>}
              {label && <em>{label}</em>}
              {linked}
            </span>
          )}
        </span>
      </button>
      {r.time && <span className="rem-time"><Bell size={11} />{fmtTime(r.time)}</span>}
      {canCheck
        ? (
          <button className={`cell ${isDone ? 'done' : 'todo'} ${isToday ? 'is-today' : ''}`} style={isDone ? { background: 'var(--accent)' } : undefined}
            onClick={onToggle} aria-label={t('remDone')} aria-pressed={isDone}>
            {isDone && <Check size={14} strokeWidth={3} />}
          </button>
        )
        : <span className="cell na"><AlarmClock size={14} /></span>}
    </article>
  )
}

export function RemindersScreen({ store, onEdit, onAdd }: { store: Store; onEdit: (r: Reminder) => void; onAdd: () => void }) {
  const { reminders, settings } = store.data
  const cal = settings.calendar
  const tday = today()
  const tKey = toKey(tday)
  const [showDone, setShowDone] = useState(false)
  const [quick, setQuick] = useState('')
  const addQuick = () => {
    if (!quick.trim()) return
    store.upsertReminder({ title: quick.trim(), date: tKey, time: '', repeat: 'none' })
    setQuick('')
  }

  const overdue = reminders.filter((r) => r.repeat === 'none' && !r.done && fromKey(r.date) < tday)
  const todays = reminders.filter((r) => occursOn(r, tday)).sort(byTime)
  const upcoming = reminders
    .filter((r) => !(r.repeat === 'none' && r.done))
    .map((r) => ({ r, d: nextOccurrence(r, addDays(tday, 1)) }))
    .filter((x): x is { r: Reminder; d: Date } => !!x.d && !(x.r.repeat === 'none' && occursOn(x.r, tday)))
    .sort((a, b) => a.d.getTime() - b.d.getTime() || byTime(a.r, b.r))
  const done = reminders.filter((r) => r.repeat === 'none' && r.done && !occursOn(r, tday))

  const Row = ({ r, day, label }: { r: Reminder; day: Date; label?: string }) => (
    <TaskRow r={r} day={day} label={label} categories={store.data.categories}
      linked={<LinkedItems items={store.data.items.filter((i) => i.taskIds?.includes(r.id))} logs={store.data.progress} cats={store.data.categories} />}
      onToggle={() => store.toggleReminder(r.id, toKey(day))} onEdit={() => onEdit(r)} />
  )

  const empty = reminders.length === 0
  const pending = todays.filter((r) => !isDoneOn(r, tday)).length + overdue.length

  return (
    <main className="screen">
      <header className="plain-head rem-head">
        <h1>{t('remTab')}</h1>
        {pending > 0 && <span className="count">{num(pending)}</span>}
      </header>

      {overdue.length > 0 && (
        <section className="rem-sec">
          <h2 className="warn-h">{t('remOverdue')}</h2>
          <div className="task-list">{overdue.map((r) => <Row key={r.id} r={r} day={fromKey(r.date)} label={relDate(fromKey(r.date), cal)} />)}</div>
        </section>
      )}

      <section className="rem-sec">
        <h2>{t('remToday')}</h2>
        <div className="task-list">
          {todays.map((r) => <Row key={r.id} r={r} day={tday} />)}
          <form className="task-quick" onSubmit={(e) => { e.preventDefault(); addQuick() }}>
            <Plus size={18} />
            <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder={t('taskQuickPh')} enterKeyHint="done" />
            {quick.trim()
              ? <button type="submit" className="chip sel">{t('taskAdd')}</button>
              : <button type="button" className="chip" onClick={onAdd}>{t('remMore')}</button>}
          </form>
        </div>
        {empty && <p className="muted small rem-empty-hint">{t('remEmpty')}</p>}
      </section>

      {upcoming.length > 0 && (
        <section className="rem-sec">
          <h2>{t('remUpcoming')}</h2>
          <div className="task-list">{upcoming.map(({ r, d }) => <Row key={r.id} r={r} day={d} label={relDate(d, cal)} />)}</div>
        </section>
      )}

      {done.length > 0 && (
        <section className="rem-sec">
          <button className="done-toggle" onClick={() => setShowDone(!showDone)}>
            {t('remDone')} ({num(done.length)}) <ChevronDown size={14} className={showDone ? 'flip' : ''} />
          </button>
          {showDone && <div className="task-list">{done.map((r) => <Row key={r.id} r={r} day={fromKey(r.date)} label={relDate(fromKey(r.date), cal)} />)}</div>}
        </section>
      )}
      <div style={{ height: 110 }} data-today={tKey} />
    </main>
  )
}

const REPEATS: { v: ReminderRepeat; k: TKey }[] = [
  { v: 'none', k: 'rOnce' }, { v: 'daily', k: 'rDaily' }, { v: 'weekly', k: 'rWeekly' }, { v: 'everyN', k: 'rEveryN' },
]

export function ReminderSheet({ reminder, presetTitle, initialDate, defaultCategoryId, cal, categories, onCreateCategory, onClose, onSave, onDelete }: {
  reminder?: Reminder
  /** Starting title for a new task, e.g. the library item it is for. */
  presetTitle?: string
  categories: Category[]
  onCreateCategory: (name: string) => string
  /** Date for a new reminder, e.g. the day picked in the calendar. */
  initialDate?: string
  /** Category for a new task, e.g. the filter active on Today. */
  defaultCategoryId?: string
  cal: CalendarMode
  onClose: () => void
  onSave: (r: Partial<Reminder> & Pick<Reminder, 'title' | 'date' | 'time' | 'repeat'>) => void
  onDelete?: () => void
}) {
  const tKey = toKey(today())
  const tomorrow = toKey(addDays(today(), 1))
  const nextHour = `${String((new Date().getHours() + 1) % 24).padStart(2, '0')}:00`
  const [title, setTitle] = useState(reminder?.title ?? presetTitle ?? '')
  const [iconOpen, setIconOpen] = useState(false)
  const [date, setDate] = useState(reminder?.date ?? (initialDate && initialDate > tKey ? initialDate : tKey))
  const [time, setTime] = useState(reminder?.time || nextHour)
  /** A task only gets a notification when it has a time. */
  const [timed, setTimed] = useState(!!reminder?.time)
  const [categoryId, setCategoryId] = useState(reminder ? reminder.categoryId : defaultCategoryId)
  const [icon, setIcon] = useState(reminder?.icon)
  const [repeat, setRepeat] = useState<ReminderRepeat>(reminder?.repeat ?? 'none')
  const [everyDays, setEveryDays] = useState(reminder?.everyDays ?? 2)
  const [note, setNote] = useState(reminder?.note ?? '')
  const [confirmDel, setConfirmDel] = useState(false)
  const [picking, setPicking] = useState(false)

  const save = () => {
    if (!title.trim()) return
    onSave({ id: reminder?.id, title: title.trim(), date, time: timed ? time : '', categoryId, icon, repeat, everyDays: repeat === 'everyN' ? everyDays : undefined, note })
  }

  return (
    <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b>{reminder ? t('editReminder') : t('newReminder')}</b>
          <button className="badge rem-badge" onClick={() => setIconOpen(!iconOpen)} aria-label={t('icon')}>
            {icon ? <HabitIcon icon={icon} size={19} /> : <ListTodo size={19} />}
          </button>
        </div>

        <label className="lbl">{t('remTitle')}</label>
        <input autoFocus={!reminder} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('remTitlePh')} />

        <Disclosure label={t('icon')} open={iconOpen} onToggle={() => setIconOpen(!iconOpen)}
          lead={<span className="disc-tile">{icon ? <HabitIcon icon={icon} size={18} /> : <ListTodo size={16} />}</span>}>
          <IconPicker value={icon} onChange={setIcon} allowNone />
        </Disclosure>

        <label className="lbl">{t('date')}</label>
        <div className="chips">
          <button className={`chip ${date === tKey ? 'sel' : ''}`} onClick={() => setDate(tKey)}>{t('dToday')}</button>
          <button className={`chip ${date === tomorrow ? 'sel' : ''}`} onClick={() => setDate(tomorrow)}>{t('dTomorrow')}</button>
          <button className={`chip ${date !== tKey && date !== tomorrow ? 'sel' : ''}`} onClick={() => setPicking(!picking)} aria-expanded={picking}>
            <CalendarDays size={14} />
            {date !== tKey && date !== tomorrow ? shortDate(fromKey(date), cal) : t('dPick')}
          </button>
        </div>
        {picking && (
          <DatePicker value={date} cal={cal} minDate={reminder && reminder.date < tKey ? reminder.date : tKey}
            onChange={(k) => { setDate(k); setPicking(false) }} />
        )}
        {!picking && <p className="date-hint">{longDate(fromKey(date), cal)}</p>}

        <label className="switch-row">
          <span><Bell size={15} />{t('remindAt')}</span>
          <input type="checkbox" className="switch" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
        </label>
        {timed && <TimePicker value={time} onChange={setTime} />}

        <label className="lbl">{t('category')}</label>
        <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} onCreate={onCreateCategory} />

        <label className="lbl">{t('repeat')}</label>
        <div className="chips scroll-row">
          {REPEATS.map(({ v, k }) => (
            <button key={v} className={`chip ${repeat === v ? 'sel' : ''}`} onClick={() => setRepeat(v)}>{t(k)}</button>
          ))}
        </div>
        {repeat === 'everyN' && (
          <div className="custom">
            <div className="row">{t('every')}
              <span className="stepper">
                <button onClick={() => setEveryDays(Math.max(2, everyDays - 1))}>−</button>
                <b>{num(everyDays)}</b>
                <button onClick={() => setEveryDays(Math.min(90, everyDays + 1))}>+</button>
              </span>
              {t('daysOnce')}
            </div>
          </div>
        )}

        <label className="lbl">{t('noteOpt')}</label>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />

        <div className="sheet-foot">
        <button className="primary" disabled={!title.trim()} onClick={save}><Plus size={17} style={{ verticalAlign: -3 }} /> {reminder ? t('saveChanges') : t('remSave')}</button>
        {onDelete && (
          confirmDel
            ? <button className="danger" onClick={onDelete}>{t('deleteSure')}</button>
            : <button className="ghost-danger" onClick={() => setConfirmDel(true)}>{t('remDelete')}</button>
        )}
        </div>
      </div>
    </div>
  )
}
