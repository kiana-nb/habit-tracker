import {
  Fragment, useEffect, useMemo, useRef, useState,
  type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  ArrowLeft, ArrowRight, Bell, BellRing, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet,
  FlaskConical, Flame, GripVertical, HardDrive, House, Languages, ListTodo, Moon, NotebookPen, Pencil, Plus, Sparkles,
  Sun, Sunset, Tags, Trash2, Trophy, TrendingUp, Upload, X, type UiIcon,
  Settings2, Library as LibraryIcon, Eye, EyeOff, Ellipsis,
} from './lib/ui-icons'
import type { AppData, CalendarMode, Category, Theme, Habit, HomeSection, HomeView, Lang, NavTab, LibItem, Priority, Reminder, Schedule } from './types'
import { RemindersScreen, ReminderSheet, TaskRow } from './Reminders'
import { Badge, CategoryPicker, DayCell, Disclosure, IconPicker } from './parts'
import { JournalCard, JournalSheet } from './Journal'
import { CalendarScreen } from './Calendar'
import { ItemPage, ItemSheet, LibraryScreen, LogSheet, doingItems, look } from './Library'
import { KindMini, LinkedItems, progressLabel } from './Library'
import { TimePicker } from './TimePicker'
import { useBackClose } from './lib/back'
import { haptic, paintStatusBar } from './lib/native'
import { DatePicker } from './DatePicker'
import {
  addDays, dayNum, fromKey, gregDayNum, isDue, longDate, monthDays, monthLabel, restReason,
  satIndex, scheduleLabel, shortDate, toKey, today, weekHeaders, weekdayName, weekdayShort,
} from './lib/date'
import { digits, isRtl, num, setLang, t, type TKey } from './lib/i18n'
import { HABIT_SPRITES, HabitIcon, spriteId } from './lib/icons'
import { exportCSV, exportJSON, parseImport, sortHabits, stats, useStore } from './lib/store'
import { isDoneOn, minutesOf, occursOn } from './lib/reminderItems'
import { nextReminder, requestPermission, sendTest, useNotifState, useReminderLoop } from './lib/reminders'

type Store = ReturnType<typeof useStore>

const PRI_STYLE: Record<Priority, { bg: string; fg: string }> = {
  1: { bg: '#f6dcd3', fg: '#b4553a' },
  2: { bg: '#f3e6cf', fg: '#a07226' },
  3: { bg: '#dde8f1', fg: '#4a7598' },
  4: { bg: '#ebe7e1', fg: '#857a6e' },
}

/** Applies the theme to <html> and keeps the browser bar colour in step, including system changes. */
function useTheme(theme: Theme) {
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const paint = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#161616' : '#f5f5f3')
      paintStatusBar(dark)
    }
    paint()
    mq.addEventListener('change', paint)
    return () => mq.removeEventListener('change', paint)
  }, [theme])
}

type Tab = 'today' | NavTab | 'more'

const TAB_META: Record<Exclude<Tab, never>, { I: UiIcon; k: TKey }> = {
  today: { I: House, k: 'today' }, calendar: { I: CalendarDays, k: 'calTab' }, library: { I: LibraryIcon, k: 'libTab' },
  reminders: { I: ListTodo, k: 'remTab' }, more: { I: Ellipsis, k: 'moreTab' },
}
const NAV_TABS: NavTab[] = ['calendar', 'library', 'reminders']
/** The two pinned tabs, always two distinct known ones. */
function navTabs(saved?: NavTab[]): [NavTab, NavTab] {
  const ok = (saved ?? []).filter((x, i, a) => NAV_TABS.includes(x) && a.indexOf(x) === i)
  const out = [...ok, ...(['calendar', 'library'] as NavTab[]).filter((x) => !ok.includes(x)), ...NAV_TABS].filter((x, i, a) => a.indexOf(x) === i)
  return [out[0], out[1]]
}

export default function App() {
  const store = useStore()
  // Language is applied before rendering children so every t() call below uses it.
  setLang(store.data.settings.lang)
  useReminderLoop(store.data)
  useTheme(store.data.settings.theme)
  const [tab, setTab] = useState<Tab>('today')
  const [detailId, setDetailId] = useState<string | null>(null)
  /** forItem: a habit or task started from a library item, linked to it once saved. */
  const [sheet, setSheet] = useState<{ habit?: Habit; startDate?: string; categoryId?: string; preset?: Partial<Habit>; forItem?: string } | null>(null)
  const [remSheet, setRemSheet] = useState<{ reminder?: Reminder; date?: string; categoryId?: string; title?: string; forItem?: string } | null>(null)
  /** Category filter on Today. New habits and tasks added from Today start in it. */
  const [todayCat, setTodayCat] = useState<string | null>(null)
  const activeCat = store.data.categories.some((c) => c.id === todayCat) ? todayCat : null
  const newIn = tab === 'today' && activeCat ? activeCat : undefined
  const [manageCats, setManageCats] = useState(false)
  /** Library: the open item page, the item whose progress is being logged, and the add sheet. */
  const [itemId, setItemId] = useState<string | null>(null)
  const [logId, setLogId] = useState<string | null>(null)
  const [itemSheet, setItemSheet] = useState<{ item?: LibItem } | null>(null)
  const [calDate, setCalDate] = useState(() => toKey(today()))
  /** Date for the "add a habit or a reminder" chooser, when open. */
  const [addFor, setAddFor] = useState<string | null>(null)
  /** Date of the journal entry being written, when the journal sheet is open. */
  const [journalFor, setJournalFor] = useState<string | null>(null)
  // System back closes the newest layer first; from another tab it returns to Today.
  useBackClose(tab !== 'today', () => setTab('today'))
  useBackClose(!!detailId, () => setDetailId(null))
  useBackClose(!!itemId, () => setItemId(null))
  useBackClose(!!addFor, () => setAddFor(null))
  useBackClose(!!sheet, () => setSheet(null))
  useBackClose(!!remSheet, () => setRemSheet(null))
  useBackClose(!!itemSheet, () => setItemSheet(null))
  useBackClose(!!logId, () => setLogId(null))
  useBackClose(!!journalFor, () => setJournalFor(null))
  useBackClose(manageCats, () => setManageCats(false))
  const newCategory = (name: string) =>
    store.upsertCategory({ name, color: COLORS[store.data.categories.length % COLORS.length] })
  const detail = store.data.habits.find((h) => h.id === detailId)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [detailId, tab])

  const openItem = store.data.items.find((i) => i.id === itemId)
  const logItem = store.data.items.find((i) => i.id === logId)
  const overlay = !!detail
  const pinned = navTabs(store.data.settings.navTabs)
  const onAdd = () => {
    if (tab === 'library') setItemSheet({})
    else if (tab === 'reminders') setRemSheet({})
    else setAddFor(tab === 'calendar' ? calDate : toKey(today()))
  }

  return (
    <div className="shell">
      <div className="app">
        {detail ? (
          <Detail habit={detail} store={store} onBack={() => setDetailId(null)} onEdit={() => setSheet({ habit: detail })}
            onOpenItem={(id) => { setDetailId(null); setItemId(id); setTab('library') }} onLog={setLogId} />
        ) : tab === 'more' ? (
          <SettingsScreen store={store} onGo={setTab} />
        ) : tab === 'today' ? (
          <Today store={store} cat={activeCat} onCat={setTodayCat} onManageCats={() => setManageCats(true)}
            onOpen={setDetailId} onAdd={() => setSheet({ categoryId: activeCat ?? undefined })}
            onJournal={() => setJournalFor(toKey(today()))} onEditTask={(r) => setRemSheet({ reminder: r })}
            onLog={setLogId} onOpenItem={(id) => { setItemId(id); setTab('library') }} />
        ) : tab === 'calendar' ? (
          <CalendarScreen store={store} selected={calDate} onSelect={setCalDate} onAddFor={setAddFor}
            onOpenHabit={setDetailId} onOpenItem={setItemId} onEditReminder={(r) => setRemSheet({ reminder: r })} onOpenJournal={setJournalFor} />
        ) : tab === 'library' ? (
          <LibraryScreen store={store} onOpen={setItemId} onAdd={() => setItemSheet({})} onLog={setLogId} />
        ) : (
          <RemindersScreen store={store} onEdit={(r) => setRemSheet({ reminder: r })} onAdd={() => setRemSheet({})} />
        )}

        {!overlay && (
          <nav className="nav">
            {(['today', pinned[0], 'add', pinned[1], 'more'] as const).map((id) => {
              if (id === 'add') return <button key="add" className="nav-add" onClick={onAdd} aria-label={t('add')}><Plus size={26} /></button>
              const { I, k } = TAB_META[id]
              // More stays lit while one of its tabs is open.
              const on = tab === id || (id === 'more' && tab !== 'today' && !pinned.includes(tab as NavTab))
              return <button key={id} className={on ? 'on' : ''} onClick={() => setTab(id)}><I size={21} />{t(k)}</button>
            })}
          </nav>
        )}

        {openItem && (
          <ItemPage item={openItem} store={store} onBack={() => setItemId(null)} onLog={() => setLogId(openItem.id)}
            onEdit={() => setItemSheet({ item: openItem })}
            onNewHabit={() => { const lk = look(openItem, store.data.categories); setSheet({ forItem: openItem.id, categoryId: openItem.categoryId, preset: { name: openItem.title, icon: lk.icon } }) }}
            onNewTask={() => setRemSheet({ forItem: openItem.id, categoryId: openItem.categoryId, title: openItem.title + ': ' })}
            onOpenHabit={(id) => { setItemId(null); setDetailId(id) }} />
        )}
        {sheet && (
          <HabitSheet
            habit={sheet.habit}
            startDate={sheet.startDate}
            defaultCategoryId={sheet.categoryId}
            categories={store.data.categories}
            onCreateCategory={newCategory}
            onClose={() => setSheet(null)}
            preset={sheet.preset}
            onSave={(h) => { const id = store.upsertHabit(h); if (sheet.forItem) store.toggleLink(sheet.forItem, 'habit', id, true); setSheet(null) }}
            onDelete={sheet.habit ? () => { store.deleteHabit(sheet.habit!.id); setSheet(null); setDetailId(null) } : undefined}
          />
        )}
        {addFor && (
          <AddChooser date={addFor} cal={store.data.settings.calendar} onClose={() => setAddFor(null)}
            onHabit={() => { setSheet({ startDate: addFor, categoryId: newIn }); setAddFor(null) }}
            onReminder={() => { setRemSheet({ date: addFor, categoryId: newIn }); setAddFor(null) }}
            onLibrary={() => { setItemSheet({}); setAddFor(null) }}
            onJournal={addFor <= toKey(today()) ? () => { setJournalFor(addFor); setAddFor(null) } : undefined} />
        )}
        {remSheet && (
          <ReminderSheet
            reminder={remSheet.reminder}
            initialDate={remSheet.date}
            defaultCategoryId={remSheet.categoryId}
            cal={store.data.settings.calendar}
            categories={store.data.categories}
            onCreateCategory={newCategory}
            onClose={() => setRemSheet(null)}
            presetTitle={remSheet.title}
            onSave={(r) => { const id = store.upsertReminder(r); if (remSheet.forItem) store.toggleLink(remSheet.forItem, 'task', id, true); setRemSheet(null) }}
            onDelete={remSheet.reminder ? () => { store.deleteReminder(remSheet.reminder!.id); setRemSheet(null) } : undefined}
          />
        )}
        {itemSheet && (
          <ItemSheet item={itemSheet.item} categories={store.data.categories} cal={store.data.settings.calendar} onCreateCategory={newCategory} onClose={() => setItemSheet(null)}
            onSave={(it) => { const id = store.upsertItem(it); setItemSheet(null); setTab('library'); if (!itemSheet.item) setItemId(id) }} />
        )}
        {logItem && <LogSheet item={logItem} store={store} onClose={() => setLogId(null)} />}
        {manageCats && (
          <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && setManageCats(false)}>
            <div className="sheet cat-sheet">
              <div className="grab" />
              <div className="sheet-head">
                <button className="icon-btn" onClick={() => setManageCats(false)} aria-label="close"><X size={18} /></button>
                <b>{t('categories')}</b>
                <span className="badge rem-badge"><Tags size={19} /></span>
              </div>
              <CategoriesPanel store={store} />
            </div>
          </div>
        )}
        {journalFor && (
          <JournalSheet
            key={journalFor}
            dateKey={journalFor}
            cal={store.data.settings.calendar}
            entry={store.data.journal[journalFor]}
            onSave={(e) => store.saveJournal(journalFor, e)}
            onClear={() => store.clearJournal(journalFor)}
            onClose={() => setJournalFor(null)}
          />
        )}
      </div>
    </div>
  )
}

const Ico = ({ I, size = 17 }: { I: UiIcon; size?: number }) => <I size={size} className="ico" />

/* ------------------------------------------------------------------ Today */

function greeting(): { text: string; I: UiIcon } {
  const h = new Date().getHours()
  if (h < 5) return { text: t('greetNight'), I: Moon }
  if (h < 12) return { text: t('greetMorning'), I: Sparkles }
  if (h < 17) return { text: t('greetNoon'), I: Sun }
  return { text: t('greetEvening'), I: Sunset }
}



/** Bottom sheet for choosing the pixel icon next to the greeting (or the default time-of-day icon). */
function GreetIconSheet({ value, onPick, onClose }: { value?: string; onPick: (v: string | undefined) => void; onClose: () => void }) {
  const g = greeting()
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="sheet-head">
          <b>{t("greetIconPick")}</b>
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
        </div>
        <div className="icons greet-icons">
          <button className={!value ? "sel" : ""} onClick={() => onPick(undefined)} aria-label={t("greetIconAuto")}>
            <g.I size={22} strokeWidth={2} className="greet-ico" />
          </button>
          {HABIT_SPRITES.map((n) => (
            <button key={n} className={value === n ? "sel" : ""} onClick={() => onPick(n)} aria-label={n}>
              <img className="sprite" src={`/px/${n}.png`} alt="" draggable={false} />
            </button>
          ))}
        </div>
        <p className="date-hint">{t("greetIconHint")}</p>
      </div>
    </div>
  )
}

/** Apple-style activity ring showing today's completion. */
function Ring({ pct }: { pct: number }) {
  const size = 76
  const stroke = 9
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }} role="progressbar"
      aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring-in"><b>{num(Math.round(pct * 100))}<small>%</small></b></div>
    </div>
  )
}

function Today({ store, cat, onCat, onManageCats, onOpen, onAdd, onJournal, onEditTask, onLog, onOpenItem }: {
  store: Store; cat: string | null; onCat: (id: string | null) => void; onManageCats: () => void
  onOpen: (id: string) => void; onAdd: () => void; onJournal: () => void; onEditTask: (r: Reminder) => void
  onLog: (itemId: string) => void; onOpenItem: (itemId: string) => void
}) {
  const { data } = store
  const continuing = doingItems(data)
  /** Completing a task that has a linked library item offers to log progress on it. */
  const tapTask = (r: Reminder) => {
    const wasDone = isDoneOn(r, tday)
    store.toggleReminder(r.id, toKey(tday))
    const linked = continuing.find((it) => it.taskIds?.includes(r.id))
    if (!wasDone && linked) onLog(linked.id)
  }
  /** Check-in; finishing a habit that has a linked library item offers to log progress on it. */
  const tap = (h: Habit, d: Date) => {
    const key = toKey(d)
    const next = ((data.checkIns[h.id]?.[key] ?? 0) + 1) % (h.schedule.timesPerDay + 1)
    store.cycle(h, key)
    if (next === h.schedule.timesPerDay && key === toKey(today())) {
      const linked = continuing.find((it) => it.habitIds?.includes(h.id))
      if (linked) onLog(linked.id)
    }
  }
  const tday = today()
  const view = data.settings.homeView
  const isGrid = view === 'grid'
  const span = view === 'day' || isGrid ? 1 : view === '3d' ? 3 : 7
  const days = Array.from({ length: span }, (_, i) => addDays(tday, i - span + 1))
  const cellW = view === 'day' ? 44 : view === '3d' ? 38 : 26
  const grid: CSSProperties = isGrid ? {} : { gridTemplateColumns: `minmax(0, 1fr) repeat(${span}, ${cellW}px)` }
  const week = Array.from({ length: 7 }, (_, i) => addDays(tday, i - 6))
  const sorted = sortHabits(data.habits)
  const dnd = useLongPressReorder(sorted.map((h) => h.id), store.reorder)
  const byId = new Map(sorted.map((h) => [h.id, h]))
  const allHabits = dnd.order.map((id) => byId.get(id)!).filter(Boolean)
  // Reordering by drag is only offered on the unfiltered list.
  const setCat = onCat
  const inCat = (id?: string) => !cat || id === cat
  const habits = allHabits.filter((h) => inCat(h.categoryId))
  const canDrag = !cat
  const tKey = toKey(tday)
  const tasks = data.reminders
    .filter((r) => occursOn(r, tday) && inCat(r.categoryId))
    .sort((a, b) => Number(isDoneOn(a, tday)) - Number(isDoneOn(b, tday)) || minutesOf(a.time) - minutesOf(b.time) || a.createdAt - b.createdAt)
  const tasksDone = tasks.filter((r) => isDoneOn(r, tday)).length
  const [quick, setQuick] = useState('')
  /** Habits whose linked library items are expanded under the card (closed by default). */
  const [libOpen, setLibOpen] = useState<Set<string>>(new Set())
  const toggleLib = (id: string) => setLibOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const trackable = (it: LibItem) => doingItems(data).some((x) => x.id === it.id)
  const addQuick = () => {
    if (!quick.trim()) return
    store.upsertReminder({ title: quick.trim(), date: tKey, time: '', repeat: 'none', categoryId: cat ?? undefined })
    setQuick('')
  }
  const usedCats = data.categories
  const dueToday = allHabits.filter((h) => isDue(h, tday))
  const doneToday = dueToday.filter((h) => (data.checkIns[h.id]?.[toKey(tday)] ?? 0) >= h.schedule.timesPerDay)
  const pct = dueToday.length ? doneToday.length / dueToday.length : 0
  const cal = data.settings.calendar
  const weekPct = week.map((d) => {
    const due = allHabits.filter((h) => isDue(h, d))
    const k = toKey(d)
    return { d, p: due.length ? due.filter((h) => (data.checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay).length / due.length : 0 }
  })
  const g = greeting()
  const greetIcon = data.settings.greetIcon
  const [pickGreet, setPickGreet] = useState(false)

  return (
    <main className="screen">
      <header className="hero">
        <p className="hero-date"><CalendarDays size={14} />{longDate(tday, cal)}</p>
        <h1>
          {g.text}
          <button className="greet-btn" onClick={() => setPickGreet(true)} aria-label={t("greetIconPick")}>
            {greetIcon ? <img className="sprite" src={`/px/${greetIcon}.png`} alt="" width={36} height={36} draggable={false} />
              : <g.I size={26} strokeWidth={2} className="greet-ico" />}
          </button>
        </h1>
      </header>
      {pickGreet && (
        <GreetIconSheet value={greetIcon} onClose={() => setPickGreet(false)}
          onPick={(v) => { store.setSettings({ greetIcon: v }); setPickGreet(false) }} />
      )}

      <section className="summary">
        <Ring pct={pct} />
        <div className="summary-text">
          <small>{t('todayProgress')}</small>
          <b>{t('of', { a: doneToday.length, b: dueToday.length })}</b>
          <span>
            {dueToday.length === 0 ? t('nothingDue')
              : doneToday.length >= dueToday.length ? t('allDoneMsg')
              : t('leftMsg', { n: dueToday.length - doneToday.length })}
          </span>
        </div>
        <div className="summary-week" aria-hidden>
          {weekPct.map(({ d, p }, i) => (
            <div key={i} className={i === 6 ? "is-today" : ""}>
              <span className="wk-bar"><i style={{ height: `${Math.max(p, 0.04) * 100}%` }} /></span>
              <small>{weekdayName(d.getDay(), "narrow")}</small>
            </div>
          ))}
        </div>
      </section>

      {(
        <div className="cat-filter" role="tablist">
          <button role="tab" aria-selected={!cat} className={!cat ? 'on' : ''} onClick={() => setCat(null)}>{t('all')}</button>
          {usedCats.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? 'on' : ''}
              style={cat === c.id ? { background: c.color + '26', color: c.color, borderColor: c.color + '66' } : {}}
              onClick={() => setCat(cat === c.id ? null : c.id)}>
              <i className="cat-dot" style={{ background: c.color }} />{c.name}
            </button>
          ))}
          <button className="cat-gear" onClick={onManageCats} aria-label={t('categories')} title={t('categories')}>
            {usedCats.length ? <Settings2 size={15} /> : <><Plus size={14} />{t('newCategory')}</>}
          </button>
        </div>
      )}

      {homeOrder(data.settings.homeOrder).filter((sec) => !data.settings.homeHidden?.includes(sec)).map((sec) => ({
        habits: (
          <Fragment key="habits">
          <div className={`strip v-${view}`} style={grid}>
            <ViewPicker view={view} onChange={(v) => store.setSettings({ homeView: v })} />
            {!isGrid && days.map((d, i) => {
              const isT = i === span - 1
              return (
                <div key={i} className={isT ? 'is-today' : ''}>
                  <small>{isT ? t('today') : view === 'week' ? weekdayName(d.getDay(), 'narrow') : weekdayShort(d)}</small>
                  <b>{dayNum(d, cal)}</b>
                  {cal === 'both' && <em>{gregDayNum(d)}</em>}
                </div>
              )
            })}
          </div>
    
          <div className={`list v-${view}`}>
            {allHabits.length === 0 && <button className="empty" onClick={onAdd}>{t('empty')}</button>}
            {allHabits.length > 0 && habits.length === 0 && <p className="empty small">{t('dayEmpty')}</p>}
            {isGrid && habits.map((h) => {
              const k = toKey(tday)
              const c = data.checkIns[h.id]?.[k] ?? 0
              const done = c >= h.schedule.timesPerDay
              return (
                <article key={h.id} className={`tile ${done ? 'done' : ''} ${isDue(h, tday) ? '' : 'not-due'}`}
                  style={{ '--hc': h.color } as CSSProperties}>
                  <div className="tile-top">
                    <Badge habit={h} />
                    <DayCell habit={h} date={tday} count={c} isToday onTap={() => tap(h, tday)} />
                  </div>
                  <button className="tile-body" onClick={() => onOpen(h.id)}>
                    <b>{h.name}</b>
                    <span>{scheduleLabel(h)}</span>
                  </button>
                  <div className="tile-week" aria-hidden>
                    {week.map((d) => {
                      const n = data.checkIns[h.id]?.[toKey(d)] ?? 0
                      const cls = n >= h.schedule.timesPerDay ? 'full' : n > 0 ? 'part' : isDue(h, d) ? 'due' : ''
                      return <i key={toKey(d)} className={cls} />
                    })}
                  </div>
                </article>
              )
            })}
            {!isGrid && habits.map((h) => {
              const linkedLib = data.items.filter((i) => i.habitIds?.includes(h.id))
              const libIsOpen = libOpen.has(h.id) && linkedLib.length > 0
              return (
                <article key={h.id} className={`card ${isDue(h, tday) ? '' : 'not-due'} ${dnd.dragId === h.id ? 'dragging' : ''}`}
                  style={{ ...grid, ...dnd.styleFor(h.id) }} {...(canDrag ? dnd.bind(h.id) : {})}>
                  <div className="card-main" role="button" tabIndex={0} onClick={() => onOpen(h.id)}
                    onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(h.id) } }}>
                    <Badge habit={h} />
                    <div className="card-text">
                      <b>{h.name}</b>
                      <span>
                        <Pri p={h.priority} />
                        {scheduleLabel(h)}
                      </span>
                      {linkedLib.length > 0 && (
                        <span className="lib-tags">
                          <LinkedItems items={linkedLib} logs={data.progress} cats={data.categories} open={libIsOpen} onToggle={() => toggleLib(h.id)} />
                        </span>
                      )}
                    </div>
                  </div>
                  {days.map((d, i) => (
                    <DayCell key={i} habit={h} date={d} count={data.checkIns[h.id]?.[toKey(d)] ?? 0} isToday={i === span - 1}
                      onTap={() => tap(h, d)} />
                  ))}
                  {libIsOpen && (
                    <div className="card-libs">
                      {linkedLib.map((it) => (
                        <div key={it.id} className="card-lib">
                          <button className="card-lib-main" onClick={() => onOpenItem(it.id)}>
                            <KindMini item={it} cats={data.categories} />
                            <span><b><bdi>{it.title}</bdi></b><small>{progressLabel(it, data.progress)}</small></span>
                          </button>
                          {it.status === 'doing' && trackable(it) && (
                            <button className="lib-plus" onClick={() => onLog(it.id)} aria-label={t('libLog')}><Plus size={16} /></button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
            {habits.length > 1 && canDrag && !dnd.dragId && !isGrid && <p className="hint"><GripVertical size={13} />{t('dragHint')}</p>}
          </div>
          </Fragment>
        ),
        journal: (
          <Fragment key="journal">
          <JournalCard entry={data.journal[tKey]} onOpen={onJournal} />
          </Fragment>
        ),
        continue: (
          <Fragment key="continue">
          {continuing.length > 0 && (
            <section className="continue">
              <div className="sec-head"><h2><LibraryIcon size={18} />{t('libContinue')}</h2></div>
              <div className="continue-row">
                {continuing.map((it) => (
                  <article key={it.id} className="continue-card">
                    <button className="continue-main" onClick={() => onOpenItem(it.id)}>
                      <KindMini item={it} cats={data.categories} />
                      <span><b><bdi>{it.title}</bdi></b><small>{progressLabel(it, data.progress)}</small></span>
                    </button>
                    <button className="lib-plus" onClick={() => onLog(it.id)} aria-label={t('libLog')}><Plus size={16} /></button>
                  </article>
                ))}
              </div>
            </section>
          )}
          </Fragment>
        ),
        tasks: (
          <Fragment key="tasks">
          <section className="tasks">
            <div className="sec-head">
              <h2><ListTodo size={18} />{t('tasksToday')}</h2>
              {tasks.length > 0 && <span className="count">{num(tasksDone)}/{num(tasks.length)}</span>}
            </div>
            <div className="task-list">
              {tasks.map((r) => (
                <TaskRow key={r.id} r={r} day={tday} categories={data.categories}
                  linked={<LinkedItems items={data.items.filter((i) => i.taskIds?.includes(r.id))} logs={data.progress} cats={data.categories} />}
                  onToggle={() => tapTask(r)} onEdit={() => onEditTask(r)} />
              ))}
              <form className="task-quick" onSubmit={(e) => { e.preventDefault(); addQuick() }}>
                <Plus size={18} />
                <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder={t('taskQuickPh')} enterKeyHint="done" />
                {quick.trim() && <button type="submit" className="chip sel">{t('taskAdd')}</button>}
              </form>
            </div>
          </section>
          </Fragment>
        ),
      })[sec])}
    </main>
  )
}

const VIEWS = [['day', 'viewDay'], ['3d', 'view3'], ['week', 'viewWeek'], ['grid', 'viewGrid']] as const

/** "My habits" title with a chevron that opens a small menu to pick the day / 4-day / week view. */
function ViewPicker({ view, onChange }: { view: HomeView; onChange: (v: HomeView) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  const current = VIEWS.find(([v]) => v === view)![1]

  return (
    <div className="view-picker" ref={ref}>
      <button className="view-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        <h2>{t('myHabits')}</h2>
        <span>{t(current)}<ChevronDown size={14} className={open ? 'flip' : ''} /></span>
      </button>
      {open && (
        <div className="view-menu" role="menu">
          {VIEWS.map(([v, k]) => (
            <button key={v} role="menuitemradio" aria-checked={view === v} className={view === v ? 'on' : ''}
              onClick={() => { onChange(v); setOpen(false) }}>
              {t(k)}{view === v && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Long-press (≈0.4s) then drag to reorder. Works with touch and mouse.
 * A quick tap or a scroll never starts a drag, and the click that ends a drag is swallowed.
 */
function useLongPressReorder(ids: string[], onCommit: (ids: string[]) => void) {
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; dy: number } | null>(null)
  const s = useRef({ timer: 0, x0: 0, y0: 0, slot: 0, active: false, swallow: false })

  useEffect(() => {
    // While dragging, stop the page from scrolling under the finger.
    const block = (e: TouchEvent) => { if (s.current.active) e.preventDefault() }
    document.addEventListener('touchmove', block, { passive: false })
    return () => document.removeEventListener('touchmove', block)
  }, [])

  const order = drag ? move(ids, drag.from, drag.to) : ids

  const end = () => {
    clearTimeout(s.current.timer)
    if (!s.current.active) return
    s.current.active = false
    if (drag && drag.from !== drag.to) onCommit(move(ids, drag.from, drag.to))
    setDrag(null)
  }

  const bind = (id: string) => ({
    'data-dnd': '',
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      const el = e.currentTarget
      const pid = e.pointerId
      Object.assign(s.current, { x0: e.clientX, y0: e.clientY, swallow: false })
      clearTimeout(s.current.timer)
      s.current.timer = window.setTimeout(() => {
        const cards = el.parentElement?.querySelectorAll(':scope > [data-dnd]') ?? []
        const a = cards[0]?.getBoundingClientRect()
        const b = cards[1]?.getBoundingClientRect()
        s.current.slot = a && b ? b.top - a.top : el.offsetHeight + 10
        s.current.active = true
        s.current.swallow = true
        try { el.setPointerCapture(pid) } catch { /* pointer already gone */ }
        haptic('select')
        const from = ids.indexOf(id)
        setDrag({ id, from, to: from, dy: 0 })
      }, 400)
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const st = s.current
      if (!st.active) {
        if (Math.hypot(e.clientX - st.x0, e.clientY - st.y0) > 8) clearTimeout(st.timer)
        return
      }
      const dy = e.clientY - st.y0
      setDrag((d) => d && { ...d, dy, to: Math.max(0, Math.min(ids.length - 1, d.from + Math.round(dy / st.slot))) })
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClickCapture: (e: ReactMouseEvent) => {
      if (s.current.swallow) {
        e.stopPropagation()
        e.preventDefault()
        s.current.swallow = false
      }
    },
    onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
  })

  const styleFor = (id: string): CSSProperties | undefined =>
    drag?.id === id ? { transform: `translateY(${drag.dy - (drag.to - drag.from) * s.current.slot}px) scale(1.03)` } : undefined

  return { order, dragId: drag?.id ?? null, bind, styleFor }
}

function move<T>(arr: T[], from: number, to: number) {
  const next = [...arr]
  const [x] = next.splice(from, 1)
  next.splice(to, 0, x)
  return next
}

const Pri = ({ p }: { p?: Priority }) =>
  p ? <i className="pri" style={{ background: PRI_STYLE[p].fg + '22', color: PRI_STYLE[p].fg }}>P{p}</i> : null


/* ----------------------------------------------------------------- Detail */

function Detail({ habit, store, onBack, onEdit, onOpenItem, onLog }: {
  habit: Habit; store: Store; onBack: () => void; onEdit: () => void; onOpenItem: (id: string) => void; onLog: (id: string) => void
}) {
  const cal = store.data.settings.calendar
  const counts = store.data.checkIns[habit.id] ?? {}
  const s = stats(habit, counts)
  const [anchor, setAnchor] = useState(today())
  const lang = store.data.settings.lang
  const days = useMemo(() => monthDays(anchor, cal), [anchor, cal])
  const lead = satIndex(days[0])
  const tKey = toKey(today())
  const rtl = isRtl()
  const Back = rtl ? ArrowRight : ArrowLeft
  const Prev = rtl ? ChevronRight : ChevronLeft
  const Next = rtl ? ChevronLeft : ChevronRight
  const cat = store.data.categories.find((c) => c.id === habit.categoryId)
  const skippedToday = restReason(habit, today()) === 'skip'
  const linkedCount = store.data.items.filter((i) => i.habitIds?.includes(habit.id)).length
  const noteCount = Object.keys(store.data.notes[habit.id] ?? {}).length
  const detailTabs = ['cal', 'notes', 'lib', 'about'] as const
  const [dTab, setDTab] = useState<(typeof detailTabs)[number]>('cal')

  return (
    <main className="screen">
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label={t('back')}><Back size={18} /></button>
        <b>{t('details')}</b>
        <button className="icon-btn" onClick={onEdit} aria-label={t('edit')}><Pencil size={16} /></button>
      </div>

      <div className="detail-head2">
        <Badge habit={habit} big />
        <div className="detail-head2-text">
          <h1>{habit.name}</h1>
          <p className="muted"><Pri p={habit.priority} /> {scheduleLabel(habit)}</p>
          <div className="detail-tags">
            {cat && <span className="cat-tag"><i className="cat-dot" style={{ background: cat.color }} />{cat.name}</span>}
            {(isDue(habit, today()) || skippedToday) && (
              <button className={`chip mini-chip ${skippedToday ? 'sel' : ''}`} onClick={() => store.toggleSkip(habit.id, tKey)} title={t('restTodayHint')}>
                <Moon size={13} />{skippedToday ? t('restTodayOff') : t('restToday')}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="stat-row compact">
        <div className="stat"><Flame size={18} color="#e3895f" /><b>{num(s.current)}</b><small>{t('streak')}</small></div>
        <div className="stat"><Trophy size={18} color="#c9a24a" /><b>{num(s.best)}</b><small>{t('best')}</small></div>
        <div className="stat"><TrendingUp size={18} color="#7d9a7f" /><b>{num(s.rate)}%</b><small>{t('last30')}</small></div>
      </div>

      <div className="lib-tabs detail-tabs" role="tablist" style={{ '--ic': habit.color } as CSSProperties}>
        {detailTabs.map((tb) => (
          <button key={tb} role="tab" aria-selected={dTab === tb} className={dTab === tb ? 'on' : ''} onClick={() => setDTab(tb)}>
            {t(tb === 'cal' ? 'calTab' : tb === 'notes' ? 'noteDay' : tb === 'lib' ? 'libTab' : 'about')}
            {tb === 'lib' && <small>{num(linkedCount)}</small>}
            {tb === 'notes' && noteCount > 0 && <small>{num(noteCount)}</small>}
          </button>
        ))}
      </div>

      {dTab === 'cal' && (
      <section className="panel tab-panel">
        <div className="month-head">
          <button className="icon-btn" onClick={() => setAnchor(addDays(days[0], -1))}><Prev size={18} /></button>
          <b key={lang}>{monthLabel(days[0], cal)}</b>
          <button className="icon-btn" onClick={() => setAnchor(addDays(days[days.length - 1], 1))}><Next size={18} /></button>
        </div>
        <div className="month">
          {weekHeaders().map((w) => <small key={w}>{w}</small>)}
          {Array.from({ length: lead }, (_, i) => <span key={'e' + i} />)}
          {days.map((d) => {
            const k = toKey(d)
            const c = counts[k] ?? 0
            const full = c >= habit.schedule.timesPerDay
            const future = k > tKey
            return (
              <button key={k} disabled={future}
                className={`mday ${full ? 'full' : c ? 'part' : ''} ${k === tKey ? 'today' : ''} ${isDue(habit, d) ? 'due' : ''} ${restReason(habit, d) ? 'rest' : ''}`}
                style={full ? { background: habit.color } : c ? { background: habit.color + '66' } : {}}
                onClick={() => store.cycle(habit, k)}>
                {dayNum(d, cal)}
                {cal === 'both' && <em>{gregDayNum(d)}</em>}
                {k === tKey && <i className="today-dot" />}
                {store.data.notes[habit.id]?.[k] && <i className="note-dot" />}
              </button>
            )
          })}
        </div>
        <p className="legend">
          <i className="lg due" />{t('legendDue')}
          <i className="lg" style={{ background: habit.color + '66' }} />{t('legendPart')}
          <i className="lg" style={{ background: habit.color }} />{t('legendFull')}
          <i className="lg rest" />{t('legendRest')}
          <i className="lg today" />{t('today')}
        </p>
      </section>
      )}

      {dTab === 'notes' && <DayNote habit={habit} store={store} />}
      {dTab === 'lib' && <LinkedLibrary habit={habit} store={store} onOpenItem={onOpenItem} onLog={onLog} />}

      {dTab === 'about' && (
        <section className="panel tab-panel">
          <h3><Ico I={NotebookPen} />{t('note')}</h3>
          <p className="note">{habit.note || <span className="muted">{t('noNote')}</span>}</p>
          <h3 className="about-h"><Ico I={Bell} />{t('reminders')}</h3>
          <div className="chips">
            {habit.reminders.length
              ? habit.reminders.map((r) => <span key={r} className="chip"><Bell size={13} />{digits(r)}</span>)
              : <span className="muted">{t('noReminders')}</span>}
          </div>
        </section>
      )}
      <div style={{ height: 40 }} />
    </main>
  )
}

/** Library items linked to this habit, with progress and a quick log button. */
function LinkedLibrary({ habit, store, onOpenItem, onLog }: { habit: Habit; store: Store; onOpenItem: (id: string) => void; onLog: (id: string) => void }) {
  const linked = store.data.items.filter((i) => i.habitIds?.includes(habit.id))
  return (
    <section className="panel tab-panel">
      {!linked.length && <p className="muted small">{t('habitLibEmpty')}</p>}
      {linked.map((it) => (
        <article key={it.id} className="continue-card detail-lib">
          <button className="continue-main" onClick={() => onOpenItem(it.id)}>
            <KindMini item={it} cats={store.data.categories} />
            <span><b dir="auto">{it.title}</b><small>{progressLabel(it, store.data.progress)}</small></span>
          </button>
          {it.status !== 'done' && (it.total || it.parts?.length) ? <button className="lib-plus" onClick={() => onLog(it.id)} aria-label={t('libLog')}><Plus size={16} /></button> : null}
        </article>
      ))}
    </section>
  )
}

/** A note for one day on this habit (today by default), saved as you type. Arrows move between days; past notes are listed below. */
function DayNote({ habit, store }: { habit: Habit; store: Store }) {
  const tKey = toKey(today())
  const [key, setKey] = useState(tKey)
  const [picking, setPicking] = useState(false)
  const mine = store.data.notes[habit.id] ?? {}
  const withNotes = Object.keys(mine).filter((k) => k !== key).sort().reverse().slice(0, 6)
  const cal = store.data.settings.calendar
  const rtl = isRtl()
  const Prev = rtl ? ChevronRight : ChevronLeft
  const Next = rtl ? ChevronLeft : ChevronRight
  const move = (n: number) => setKey(toKey(addDays(fromKey(key), n)))
  return (
    <section className="panel tab-panel">
      <div className="note-nav">
        <button className="icon-btn" onClick={() => move(-1)} aria-label="previous day"><Prev size={18} /></button>
        <button className={`note-date ${picking ? 'open' : ''}`} onClick={() => setPicking(!picking)} aria-expanded={picking}>
          <CalendarDays size={14} />{key === tKey ? t('today') + ' · ' : ''}{shortDate(fromKey(key), cal)}<ChevronDown size={13} className={picking ? 'flip' : ''} />
        </button>
        <button className="icon-btn" onClick={() => move(1)} disabled={key >= tKey} aria-label="next day"><Next size={18} /></button>
      </div>
      {picking && (
        <div className="note-picker">
          <DatePicker value={key} cal={cal} maxDate={tKey} marks={new Set(Object.keys(mine))} onChange={(k) => { setKey(k); setPicking(false) }} />
          {key !== tKey && <button className="chip" onClick={() => { setKey(tKey); setPicking(false) }}>{t('today')}</button>}
        </div>
      )}
      <textarea className="day-note" rows={4} dir="auto" value={mine[key] ?? ''}
        onChange={(e) => store.setNote(habit.id, key, e.target.value)} placeholder={t('noteTodayPh')} />
      {withNotes.length > 0 && (
        <div className="notes-recent">
          <small className="muted">{t('notesRecent')}</small>
          {withNotes.map((k) => (
            <button key={k} className="note-item" onClick={() => setKey(k)}>
              <em>{shortDate(fromKey(k), cal)}</em><span dir="auto">{mine[k]}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------ Habit sheet */

// Muted, earthy colours that sit well next to the sage accent and the pixel sprites.
const COLORS = ['#8fae84', '#6fa3a0', '#7f9cc2', '#a092c4', '#d4919c', '#d39b76', '#c9a85c', '#9a958c']
const PRESETS: { key: TKey; s: Schedule }[] = [
  { key: 'pEveryDay', s: { type: 'daily', timesPerDay: 1 } },
  { key: 'pTwice', s: { type: 'daily', timesPerDay: 2 } },
  { key: 'pEvery3', s: { type: 'interval', everyDays: 3, timesPerDay: 1 } },
  { key: 'pEvery10', s: { type: 'interval', everyDays: 10, timesPerDay: 1 } },
  { key: 'pWeekly', s: { type: 'weekdays', weekdays: [6], timesPerDay: 1 } },
]
const SAT_FIRST = [6, 0, 1, 2, 3, 4, 5]

/** Small sheet asking whether to add a habit or a reminder for a given day. */
function AddChooser({ date, cal, onClose, onHabit, onReminder, onLibrary, onJournal }: {
  date: string; cal: CalendarMode; onClose: () => void; onHabit: () => void; onReminder: () => void; onLibrary: () => void; onJournal?: () => void
}) {
  return (
    <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet chooser">
        <div className="grab" />
        <p className="chooser-date">{t('addForDay', { d: longDate(fromKey(date), cal) })}</p>
        <div className="chooser-opts">
          <button onClick={onHabit}><span className="badge habit-badge"><Sparkles size={22} /></span><b>{t('newHabit')}</b><small>{t('chooseHabitHint')}</small></button>
          <button onClick={onReminder}><span className="badge rem-badge"><ListTodo size={22} /></span><b>{t('newReminder')}</b><small>{t('chooseRemHint')}</small></button>
          <button className={onJournal ? '' : 'wide'} onClick={onLibrary}>
            <span className="badge lib-badge"><LibraryIcon size={21} /></span>
            <span className="chooser-text"><b>{t('libAdd')}</b><small>{t('chooseLibHint')}</small></span>
          </button>
          {onJournal && (
            <button onClick={onJournal}>
              <span className="badge journal-badge"><NotebookPen size={20} /></span>
              <span className="chooser-text"><b>{t('newJournal')}</b><small>{t('chooseJournalHint')}</small></span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function HabitSheet({ habit, preset, startDate, defaultCategoryId, categories, onCreateCategory, onClose, onSave, onDelete }: {
  habit?: Habit; preset?: Partial<Habit>; startDate?: string; defaultCategoryId?: string; categories: Category[]; onCreateCategory: (name: string) => string
  onClose: () => void; onSave: (h: Partial<Habit> & { name: string }) => void; onDelete?: () => void
}) {
  const [name, setName] = useState(habit?.name ?? preset?.name ?? '')
  const [icon, setIcon] = useState(habit?.icon ?? preset?.icon ?? spriteId(HABIT_SPRITES[0]))
  const [color, setColor] = useState(habit?.color ?? COLORS[0])
  const [priority, setPriority] = useState<Priority | undefined>(habit ? habit.priority : undefined)
  const [schedule, setSchedule] = useState<Schedule>(habit?.schedule ?? PRESETS[0].s)
  const [note, setNote] = useState(habit?.note ?? '')
  const [reminders, setReminders] = useState<string[]>(habit?.reminders ?? [])
  const [newTime, setNewTime] = useState('08:00')
  const [categoryId, setCategoryId] = useState(habit ? habit.categoryId : defaultCategoryId)
  const [linkJournal, setLinkJournal] = useState(!!habit?.linkJournal)
  const [confirmDel, setConfirmDel] = useState(false)
  const [lookOpen, setLookOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(!!habit && (!!habit.priority || !!habit.note || !!habit.schedule.restDays?.length || !!habit.linkJournal))
  const [remOn, setRemOn] = useState((habit?.reminders.length ?? 0) > 0)
  /** Compares repeat rules, ignoring rest days (they are picked separately). */
  const same = (a: Schedule, b: Schedule) => JSON.stringify({ ...a, restDays: undefined }) === JSON.stringify({ ...b, restDays: undefined })
  const restDays = schedule.restDays ?? []
  const toggleRest = (d: number) => {
    const next = restDays.includes(d) ? restDays.filter((x) => x !== d) : [...restDays, d]
    if (next.length < 7) setSchedule({ ...schedule, restDays: next.length ? next : undefined })
  }
  const [custom, setCustom] = useState(!PRESETS.some((p) => same(p.s, schedule)))

  const save = () => {
    if (!name.trim()) return
    onSave({ id: habit?.id, name: name.trim(), icon, color, priority, schedule, note, reminders: remOn ? reminders : [], categoryId, linkJournal, ...(!habit && startDate ? { startDate } : {}) })
  }

  return (
    <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b>{habit ? t('editHabit') : t('newHabit')}</b>
          <button className="badge" style={{ background: color + '30', color }} onClick={() => setLookOpen(!lookOpen)} aria-label={t('look')}>
            <HabitIcon icon={icon} size={20} />
          </button>
        </div>

        <label className="lbl">{t('name')}</label>
        <input autoFocus={!habit} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('namePh')} />

        <Disclosure label={t('look')} hint={t('lookHint')} open={lookOpen} onToggle={() => setLookOpen(!lookOpen)}
          lead={<span className="disc-tile" style={{ background: color + '30' }}><HabitIcon icon={icon} size={18} /></span>}>
          <IconPicker value={icon} onChange={(i?: string) => i && setIcon(i)} color={color} />
          <label className="lbl">{t('color')}</label>
          <div className="colors">
            {COLORS.map((c) => <button key={c} className={color === c ? 'sel' : ''} style={{ background: c }} onClick={() => setColor(c)} />)}
          </div>
        </Disclosure>

        <label className="lbl">{t('repeat')}</label>
        <div className="chips scroll-row">
          {PRESETS.map((p) => (
            <button key={p.key} className={`chip ${!custom && same(p.s, schedule) ? 'sel' : ''}`} onClick={() => { setSchedule({ ...p.s, restDays: schedule.restDays }); setCustom(false) }}>{t(p.key)}</button>
          ))}
          <button className={`chip ${custom ? 'sel' : ''}`} onClick={() => setCustom(true)}>{t('custom')}</button>
        </div>
        {custom && (
          <div className="custom">
            <div className="seg">
              {(['interval', 'weekdays'] as const).map((ty) => (
                <button key={ty} className={schedule.type === ty || (ty === 'interval' && schedule.type === 'daily') ? 'on' : ''}
                  onClick={() => setSchedule(ty === 'interval'
                    ? { type: 'interval', everyDays: schedule.everyDays ?? 2, timesPerDay: schedule.timesPerDay, restDays: schedule.restDays }
                    : { type: 'weekdays', weekdays: schedule.weekdays ?? [6], timesPerDay: schedule.timesPerDay })}>
                  {ty === 'interval' ? t('everyNDays') : t('weekdays')}
                </button>
              ))}
            </div>
            {schedule.type !== 'weekdays' ? (
              <div className="row">{t('every')} <Stepper value={schedule.everyDays ?? 1} min={1} max={60} onChange={(v) => setSchedule({ ...schedule, type: v === 1 ? 'daily' : 'interval', everyDays: v })} /> {t('daysOnce')}</div>
            ) : (
              <div className="wd">
                {SAT_FIRST.map((d) => {
                  const on = schedule.weekdays?.includes(d)
                  return <button key={d} className={on ? 'on' : ''} onClick={() => {
                    const w = new Set(schedule.weekdays ?? [])
                    if (on) w.delete(d); else w.add(d)
                    if (w.size) setSchedule({ ...schedule, weekdays: [...w] })
                  }}>{weekdayName(d, 'narrow')}</button>
                })}
              </div>
            )}
            <div className="row">{t('perDay')} <Stepper value={schedule.timesPerDay} min={1} max={10} onChange={(v) => setSchedule({ ...schedule, timesPerDay: v })} /> {t('times')}</div>
          </div>
        )}

        <label className="lbl">{t('category')}</label>
        <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} onCreate={onCreateCategory} />

        <label className="switch-row">
          <span><Bell size={15} />{t('reminder')}</span>
          <input type="checkbox" className="switch" checked={remOn} onChange={(e) => setRemOn(e.target.checked)} />
        </label>
        {remOn && (
          <>
            <div className="chips">
              {reminders.map((r) => (
                <button key={r} className="chip sel" onClick={() => setReminders(reminders.filter((x) => x !== r))}>
                  <Bell size={13} />{digits(r)}<X size={12} />
                </button>
              ))}
            </div>
            <div className="time-add">
              <TimePicker value={newTime} onChange={setNewTime} />
              <button className="chip sel" disabled={reminders.includes(newTime)}
                onClick={() => setReminders([...reminders, newTime].sort())}><Plus size={13} />{t('addTime', { t: digits(newTime) })}</button>
            </div>
          </>
        )}

        <Disclosure label={t('moreOptions')} hint={t('moreOptionsHint')} open={moreOpen} onToggle={() => setMoreOpen(!moreOpen)}>
          {schedule.type !== 'weekdays' && (
            <>
              <label className="lbl">{t('restDays')}</label>
              <div className="wd rest-wd">
                {SAT_FIRST.map((d) => (
                  <button key={d} className={restDays.includes(d) ? 'on' : ''} onClick={() => toggleRest(d)} aria-pressed={restDays.includes(d)}>
                    {restDays.includes(d) ? <Moon size={13} /> : weekdayName(d, 'narrow')}
                  </button>
                ))}
              </div>
              <p className="date-hint">{t('restDaysHint')}</p>
            </>
          )}

          <label className="lbl">{t('priority')}</label>
          <div className="chips">
            <button className={`chip ${priority === undefined ? 'sel' : ''}`} onClick={() => setPriority(undefined)}>{t('noPriority')}</button>
            {([1, 2, 3, 4] as Priority[]).map((p) => (
              <button key={p} className={`chip pri-chip ${priority === p ? 'sel' : ''}`}
                style={priority === p ? { background: PRI_STYLE[p].fg + '22', color: PRI_STYLE[p].fg, borderColor: PRI_STYLE[p].fg } : {}}
                onClick={() => setPriority(p)}>P{p}{p === 1 && <Flame size={13} />}</button>
            ))}
          </div>

          <label className="switch-row">
            <span><NotebookPen size={15} />{t('linkJournal')}</span>
            <input type="checkbox" className="switch" checked={linkJournal} onChange={(e) => setLinkJournal(e.target.checked)} />
          </label>

          <label className="lbl">{t('noteOpt')}</label>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('notePh')} />
        </Disclosure>
        <div className="sheet-foot">
          <button className="primary" disabled={!name.trim()} onClick={save}>{habit ? t('saveChanges') : t('save')}</button>
          {onDelete && (
            confirmDel
              ? <button className="danger" onClick={onDelete}>{t('deleteSure')}</button>
              : <button className="ghost-danger" onClick={() => setConfirmDel(true)}>{t('delete')}</button>
          )}
        </div>
      </div>
    </div>
  )
}

function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <span className="stepper">
      <button onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <b>{num(value)}</b>
      <button onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </span>
  )
}

/* --------------------------------------------------------------- Settings */

const HOME_SECTIONS: HomeSection[] = ['habits', 'journal', 'continue', 'tasks']
const HOME_LABEL: Record<HomeSection, TKey> = { habits: 'myHabits', journal: 'journal', continue: 'libContinue', tasks: 'tasksToday' }

/** Saved section order, with any section it does not mention appended in the default order. */
function homeOrder(saved?: HomeSection[]): HomeSection[] {
  const known = (saved ?? []).filter((x, i, a) => HOME_SECTIONS.includes(x) && a.indexOf(x) === i)
  return [...known, ...HOME_SECTIONS.filter((x) => !known.includes(x))]
}

/** Settings: hold a section and drag it to change Today's order. */
function HomeOrderPanel({ store }: { store: Store }) {
  const order = homeOrder(store.data.settings.homeOrder)
  const dnd = useLongPressReorder(order, (ids) => store.setSettings({ homeOrder: ids as HomeSection[] }))
  const hidden = store.data.settings.homeHidden ?? []
  const toggleHidden = (sec: HomeSection) =>
    store.setSettings({ homeHidden: hidden.includes(sec) ? hidden.filter((x) => x !== sec) : [...hidden, sec] })
  const custom = order.some((x, i) => x !== HOME_SECTIONS[i]) || hidden.length > 0
  return (
    <section className="panel">
      <h3><Ico I={House} />{t('homeOrder')}</h3>
      <p className="muted small">{t('homeOrderHint')}</p>
      <ol className="order-list">
        {(dnd.order as HomeSection[]).map((sec, i) => (
          <li key={sec} className={`${dnd.dragId === sec ? 'dragging' : ''} ${hidden.includes(sec) ? 'off' : ''}`} style={dnd.styleFor(sec)} {...dnd.bind(sec)}>
            <span className="order-n">{num(i + 1)}</span>
            <b>{t(HOME_LABEL[sec])}</b>
            <button className="icon-btn order-eye" onClick={() => toggleHidden(sec)} aria-pressed={!hidden.includes(sec)}
              aria-label={t(hidden.includes(sec) ? 'showSection' : 'hideSection')} title={t(hidden.includes(sec) ? 'showSection' : 'hideSection')}>
              {hidden.includes(sec) ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
            <GripVertical size={18} className="order-grip" />
          </li>
        ))}
      </ol>
      {custom && <button className="link-btn" onClick={() => store.setSettings({ homeOrder: undefined, homeHidden: undefined })}>{t('resetOrder')}</button>}
    </section>
  )
}

const APP_VERSION = '1.1.0'

/** More: shortcuts to the tabs not in the bottom bar, and the choice of which two are. */
function NavPanel({ store, onGo }: { store: Store; onGo: (tab: Tab) => void }) {
  const pinned = navTabs(store.data.settings.navTabs)
  const rest = NAV_TABS.filter((x) => !pinned.includes(x))
  // Picking a third tab drops the one pinned longest ago, so the bar always holds two.
  const pin = (x: NavTab) => { if (!pinned.includes(x)) store.setSettings({ navTabs: [pinned[1], x] }) }
  return (
    <>
      <section className="panel more-links">
        {rest.map((x) => {
          const { I, k } = TAB_META[x]
          return (
            <button key={x} className="more-link" onClick={() => onGo(x)}>
              <span className="more-ico"><I size={19} /></span><b>{t(k)}</b>{isRtl() ? <ChevronLeft size={18} className="more-go" /> : <ChevronRight size={18} className="more-go" />}
            </button>
          )
        })}
      </section>
      <section className="panel">
        <h3><Ico I={Ellipsis} />{t('navBar')}</h3>
        <p className="muted small">{t('navBarHint')}</p>
        <div className="nav-pick">
          {NAV_TABS.map((x) => {
            const { I, k } = TAB_META[x]
            const on = pinned.includes(x)
            return (
              <button key={x} className={on ? 'on' : ''} onClick={() => pin(x)} aria-pressed={on}>
                <I size={20} /><span>{t(k)}</span>{on && <Check size={14} className="nav-pick-check" />}
              </button>
            )
          })}
        </div>
      </section>
    </>
  )
}

function SettingsScreen({ store, onGo }: { store: Store; onGo: (tab: Tab) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const { calendar: cal, lang } = store.data.settings
  const theme = store.data.settings.theme
  const themeOpts: { v: Theme; k: TKey }[] = [{ v: 'system', k: 'themeSystem' }, { v: 'light', k: 'themeLight' }, { v: 'dark', k: 'themeDark' }]
  const calOpts: { v: CalendarMode; k: TKey }[] = [
    { v: 'jalali', k: 'jalali' }, { v: 'gregorian', k: 'gregorian' }, { v: 'both', k: 'both' },
  ]
  const langOpts: { v: Lang; l: string }[] = [{ v: 'fa', l: 'فارسی' }, { v: 'en', l: 'English' }]

  const onFile = async (f?: File) => {
    if (!f) return
    try {
      const next: AppData = parseImport(await f.text())
      if (!window.confirm(t('importConfirm', { n: next.habits.length }))) return
      store.replaceAll(next)
      setMsg(t('imported', { n: next.habits.length }))
    } catch {
      setMsg(t('badFile'))
    }
  }

  return (
    <main className="screen">
      <header className="plain-head">
        <h1>{t('moreTab')}</h1>
      </header>
      <NavPanel store={store} onGo={onGo} />
      <h2 className="more-h">{t('settings')}</h2>

      <section className="panel set-general">
        <div className="set-row">
          <span><Ico I={Moon} />{t('theme')}</span>
          <div className="seg mini">
            {themeOpts.map((o) => (
              <button key={o.v} className={theme === o.v ? 'on' : ''} onClick={() => store.setSettings({ theme: o.v })}>{t(o.k)}</button>
            ))}
          </div>
        </div>
        <div className="set-row">
          <span><Ico I={Languages} />{t('language')}</span>
          <div className="seg mini">
            {langOpts.map((o) => (
              <button key={o.v} className={lang === o.v ? 'on' : ''} onClick={() => store.setSettings({ lang: o.v })}>{o.l}</button>
            ))}
          </div>
        </div>
        <div className="set-row">
          <span><Ico I={CalendarDays} />{t('calendar')}</span>
          <div className="seg mini">
            {calOpts.map((o) => (
              <button key={o.v} className={cal === o.v ? 'on' : ''} onClick={() => store.setSettings({ calendar: o.v })}>{t(o.k)}</button>
            ))}
          </div>
        </div>
        <p className="muted small set-today">{t('todayIs', { d: longDate(today(), cal) })}</p>
      </section>

      <HomeOrderPanel store={store} />

      <CategoriesPanel store={store} />

      <RemindersPanel store={store} />

      <section className="panel">
        <h3><Ico I={HardDrive} />{t('backup')}</h3>
        <div className="btn-col">
          <button className="soft" onClick={() => exportJSON(store.data)}><Download size={17} />{t('exportJson')}</button>
          <button className="soft" onClick={() => exportCSV(store.data)}><FileSpreadsheet size={17} />{t('exportCsv')}</button>
          <button className="soft" onClick={() => fileRef.current?.click()}><Upload size={17} />{t('importFile')}</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {msg && <p className="small">{msg}</p>}
      </section>

      <section className="panel">
        <h3><Ico I={FlaskConical} />{t('demo')}</h3>
        <p className="muted small">{t('demoHint')}</p>
        {confirmReset
          ? <button className="danger" onClick={() => { store.resetDemo(); setConfirmReset(false); setMsg(t('demoDone')) }}>{t('demoSure')}</button>
          : <button className="ghost-danger" onClick={() => setConfirmReset(true)}>{t('demoReset')}</button>}
      </section>
      <p className="app-version">{t('appTitle')} · v{APP_VERSION}</p>
      <div style={{ height: 100 }} />
    </main>
  )
}

function CategoriesPanel({ store }: { store: Store }) {
  const [name, setName] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  /** Which row has its colour palette open: a category id, or 'new' for the add row. */
  const [open, setOpen] = useState<string | null>(null)
  const cats = store.data.categories
  const [newColor, setNewColor] = useState(COLORS[cats.length % COLORS.length])
  const add = () => {
    if (!name.trim()) return
    store.upsertCategory({ name: name.trim(), color: newColor })
    setName('')
    setOpen(null)
    setNewColor(COLORS[(cats.length + 1) % COLORS.length])
  }
  const toggle = (id: string) => setOpen((o) => (o === id ? null : id))
  const Palette = ({ value, onPick }: { value: string; onPick: (c: string) => void }) => (
    <div className="cat-colors">
      {COLORS.map((col) => (
        <button key={col} type="button" className={value === col ? 'sel' : ''} style={{ background: col }} onClick={() => onPick(col)} aria-label={col} aria-pressed={value === col}>
          {value === col && <Check size={13} strokeWidth={3} />}
        </button>
      ))}
    </div>
  )
  return (
    <section className="panel">
      <h3><Ico I={Tags} />{t('categories')}</h3>
      <p className="muted small cat-hint">{t('categoriesHint')}</p>
      <div className="cat-list">
        {cats.map((c) => (
          <div key={c.id} className="cat-item">
            <div className="cat-row">
              <button className={`cat-swatch ${open === c.id ? 'open' : ''}`} style={{ background: c.color }} onClick={() => toggle(c.id)} aria-label={t('color')} aria-expanded={open === c.id} />
              <input value={c.name} onChange={(e) => store.upsertCategory({ id: c.id, name: e.target.value })} aria-label={t('category')} />
              {confirm === c.id
                ? <button className="chip danger-chip" onClick={() => { store.removeCategory(c.id); setConfirm(null) }}>{t('deleteSure')}</button>
                : <button className="icon-btn" onClick={() => setConfirm(c.id)} aria-label={t('catDelete')}><Trash2 size={16} /></button>}
            </div>
            {open === c.id && <Palette value={c.color} onPick={(col) => store.upsertCategory({ id: c.id, name: c.name, color: col })} />}
          </div>
        ))}
        <form className="cat-item cat-add" onSubmit={(e) => { e.preventDefault(); add() }}>
          <div className="cat-row">
            {name.trim()
              ? <button type="button" className={`cat-swatch ${open === 'new' ? 'open' : ''}`} style={{ background: newColor }} onClick={() => toggle('new')} aria-label={t('color')} aria-expanded={open === 'new'} />
              : <span className="cat-swatch add"><Plus size={14} /></span>}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('newCategory')} />
            {name.trim() && <button type="submit" className="chip sel">{t('add')}</button>}
          </div>
          {open === 'new' && name.trim() && <Palette value={newColor} onPick={setNewColor} />}
        </form>
      </div>
    </section>
  )
}

function RemindersPanel({ store }: { store: Store }) {
  const [state, setState] = useNotifState()
  const next = nextReminder(store.data)
  return (
    <section className="panel">
      <h3><Ico I={Bell} />{t('notifications')}</h3>
      {state === 'unsupported' && <p className="muted small">{t('notifUnsupported')}</p>}
      {state === 'denied' && <p className="small warn">{t('notifDenied')}</p>}
      {state === 'default' && (
        <button className="primary slim" onClick={async () => setState(await requestPermission())}><Bell size={17} />{t('notifEnable')}</button>
      )}
      {state === 'granted' && (
        <div className="btn-col">
          <p className="small ok">{t('notifOn')}</p>
          <button className="soft" onClick={() => void sendTest()}><BellRing size={17} />{t('notifTest')}</button>
        </div>
      )}
      {next && <p className="muted small">{t('nextReminder', { name: next.habit.name, time: next.time })}</p>}
      <p className="muted small">{t('notifHint')}</p>
    </section>
  )
}
