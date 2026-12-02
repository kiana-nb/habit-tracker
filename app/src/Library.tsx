import { useMemo, useState, type CSSProperties } from 'react'
import {
  CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, ListTodo, Pencil, Play, Plus, Search, Sparkles, Trash2, Trophy, X,
} from './lib/ui-icons'
import type { AppData, CalendarMode, Category, Habit, ItemKind, ItemStatus, ItemUnit, LibItem, Part, ProgressLog, Reminder } from './types'
import { HabitIcon } from './lib/icons'
import { CategoryPicker, IconPicker } from './parts'
import { DatePicker } from './DatePicker'
import { addDays, diffDays, fromKey, shortDate, toKey, today } from './lib/date'
import { isRtl, num, t, type TKey } from './lib/i18n'
import {
  KIND_UNIT, KINDS, UNITS, guessKind, hostOf, leaves, looksLikeUrl, normUrl, partDone, progressOf, togglePart, type Progress,
} from './lib/library'
import { uid, type useStore } from './lib/store'

type Store = ReturnType<typeof useStore>
type Track = 'amount' | 'steps' | 'none'

const KIND_COLOR: Record<ItemKind, string> = {
  book: '#c9a85c', course: '#7f9cc2', series: '#a092c4', movie: '#d4919c', video: '#d39b76', trip: '#6fa3a0', link: '#9a958c', custom: '#8fae84',
}
/** Pixel icon each kind starts with, until the user picks another. */
const KIND_SPRITE: Record<ItemKind, string> = {
  book: 's:book', course: 's:study', series: 's:ticket', movie: 's:ticket', video: 's:camera', trip: 's:suitcase', link: 's:document', custom: 's:plant',
}
/** How each kind is measured by default. */
const KIND_TRACK: Record<ItemKind, Track> = {
  book: 'amount', course: 'amount', video: 'amount', series: 'steps', movie: 'none', trip: 'none', link: 'none', custom: 'none',
}

const kindLabel = (k: ItemKind) => t(('k' + k[0].toUpperCase() + k.slice(1)) as TKey)
const unitLabel = (u?: ItemUnit) => (u ? t(('u' + u[0].toUpperCase() + u.slice(1)) as TKey) : '')
const statusLabel = (s: ItemStatus) => t(s === 'someday' ? 'sSomeday' : s === 'doing' ? 'sDoing' : 'sDone')
const trackOf = (it: Pick<LibItem, 'parts' | 'total'>): Track => (it.parts?.length ? 'steps' : it.total ? 'amount' : 'none')
const pctText = (p: number) => num(Math.round(p * 100)) + '%'
const tint = (c: string) => ({ '--ic': c }) as CSSProperties

/** "120 / 320 pages", "3 / 16 steps", or nothing when there is no target. */
function amountText(item: LibItem, p: Progress) {
  if (p.total === undefined) return p.done ? `${num(p.done)} ${unitLabel(item.unit)}`.trim() : ''
  return `${num(p.done)} / ${num(p.total)} ${item.parts?.length ? t('libStepsU') : unitLabel(item.unit)}`.trim()
}

/** Icon and colour of an item: its own pick, else its category's colour, else the kind's default. */
export function look(item: Pick<LibItem, 'kind' | 'icon' | 'categoryId'>, cats: Category[] = []) {
  const cat = cats.find((c) => c.id === item.categoryId)
  return { icon: item.icon ?? KIND_SPRITE[item.kind], color: cat?.color ?? KIND_COLOR[item.kind] }
}

const Tile = ({ icon, color, size = 44 }: { icon: string; color: string; size?: number }) => (
  <span className="lib-tile" style={{ width: size, height: size, background: color + '30', color, borderRadius: size * 0.3 }}>
    <HabitIcon icon={icon} size={size * 0.6} />
  </span>
)

/** Item icon for rows elsewhere in the app (Today, habit page). */
export const KindMini = ({ item, cats }: { item: LibItem; cats: Category[] }) => {
  const l = look(item, cats)
  return <Tile icon={l.icon} color={l.color} size={40} />
}

export const progressLabel = (item: LibItem, logs: ProgressLog[]) => {
  const p = progressOf(item, logs)
  return p.pct === null ? amountText(item, p) || kindLabel(item.kind) : `${pctText(p.pct)} · ${amountText(item, p)}`
}

/** Small tags naming the library items linked to a habit or task. */
/**
 * One quiet line on a habit or task: the linked items' icons stacked; with a single item, its name
 * and progress, and "+N" for the rest. The full list is in the tooltip and on the habit page.
 */
export function LinkedItems({ items, logs, cats, open, onToggle }: {
  items: LibItem[]; logs: ProgressLog[]; cats: Category[]
  /** When given, the line becomes a toggle with a chevron. */
  open?: boolean; onToggle?: () => void
}) {
  if (!items.length) return null
  const first = items[0]
  const lk = look(first, cats)
  const pct = progressOf(first, logs).pct
  const rest = items.length - 3
  const single = items.length === 1
  const Tag = onToggle ? 'button' : 'span'
  return (
    <Tag className={`lib-line ${onToggle ? 'toggle' : ''} ${open ? 'open' : ''}`} title={items.map((i) => i.title).join(' · ')}
      {...(onToggle ? { type: 'button' as const, 'aria-expanded': !!open, onClick: (e: { stopPropagation: () => void }) => { e.stopPropagation(); onToggle() } } : {})}>
      <span className="lib-stack">
        {items.slice(0, 3).map((it) => {
          const l = look(it, cats)
          return <span key={it.id} style={{ background: l.color + '33' }}><HabitIcon icon={l.icon} size={12} /></span>
        })}
      </span>
      {single && <span className="lib-line-name" dir="auto">{first.title}</span>}
      {single && pct !== null && (
        <span className="lib-line-prog">
          <span className="lib-line-bar"><i style={{ width: `${pct * 100}%`, background: lk.color }} /></span>
          {pctText(pct)}
        </span>
      )}
      {rest > 0 && <em className="lib-line-more">+{num(rest)}</em>}
      {onToggle && <ChevronDown size={13} className="lib-line-chev" />}
    </Tag>
  )
}

const Bar = ({ pct, color, thick }: { pct: number; color: string; thick?: boolean }) => (
  <span className={`lib-bar ${thick ? 'thick' : ''}`}><i style={{ width: `${pct * 100}%`, background: color }} /></span>
)

export const doingItems = (data: AppData) => data.items.filter((i) => i.status === 'doing' && trackOf(i) !== 'none')

/* ------------------------------------------------------------ Library tab */

export function LibraryScreen({ store, onOpen, onAdd, onLog }: {
  store: Store; onOpen: (id: string) => void; onAdd: () => void; onLog: (id: string) => void
}) {
  const { items, progress, categories } = store.data
  const [kind, setKind] = useState<ItemKind | null>(null)
  const [list, setList] = useState<'someday' | 'done'>('someday')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const shown = items.filter((i) => (!kind || i.kind === kind) && (!query || i.title.toLowerCase().includes(query)))
  const byNew = (a: LibItem, b: LibItem) => b.createdAt - a.createdAt
  const doing = shown.filter((i) => i.status === 'doing').sort(byNew)
  const byDue = (a: LibItem, b: LibItem) =>
    a.dueDate && b.dueDate ? a.dueDate.localeCompare(b.dueDate) : a.dueDate ? -1 : b.dueDate ? 1 : byNew(a, b)
  const someday = shown.filter((i) => i.status === 'someday').sort(byDue)
  const cal = store.data.settings.calendar
  const done = shown.filter((i) => i.status === 'done').sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
  const usedKinds = KINDS.filter((k) => items.some((i) => i.kind === k))
  const rows = list === 'someday' ? someday : done

  const Row = ({ item }: { item: LibItem }) => {
    const p = progressOf(item, progress)
    const lk = look(item, categories)
    const host = hostOf(item.url)
    const sub = amountText(item, p) || host
    return (
      <article className={`lib-row ${item.status === 'done' ? 'is-done' : ''}`}>
        <button className="lib-row-main" onClick={() => onOpen(item.id)}>
          <Tile icon={lk.icon} color={lk.color} />
          <span className="lib-row-body">
            <b dir="auto">{item.title}</b>
            <span>{kindLabel(item.kind)}{sub && <> · {sub}</>}</span>
            {item.status === 'someday' && item.dueDate && <DueTag date={item.dueDate} cal={cal} />}
          </span>
        </button>
        {item.status === 'someday' && (
          <button className="lib-start" onClick={() => store.upsertItem({ id: item.id, title: item.title, status: 'doing' })}>
            <Play size={12} />{t('libStart')}
          </button>
        )}
        {item.status === 'done' && <span className="lib-done-mark"><Check size={15} strokeWidth={3} /></span>}
      </article>
    )
  }

  if (!items.length) {
    return (
      <main className="screen">
        <header className="plain-head"><h1>{t('libTab')}</h1></header>
        <button className="lib-empty" onClick={onAdd}>
          <span className="lib-empty-icons">
            {(['book', 'course', 'series', 'trip'] as ItemKind[]).map((k) => <Tile key={k} icon={KIND_SPRITE[k]} color={KIND_COLOR[k]} size={50} />)}
          </span>
          <b>{t('libEmptyTitle')}</b>
          <span>{t('libEmpty')}</span>
          <span className="chip sel"><Plus size={14} />{t('libAdd')}</span>
        </button>
      </main>
    )
  }

  return (
    <main className="screen">
      <header className="plain-head lib-head">
        <h1>{t('libTab')}</h1>
        <label className="lib-search">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('libSearch')} dir="auto" />
          {q && <button onClick={() => setQ('')} aria-label="clear"><X size={13} /></button>}
        </label>
      </header>

      {usedKinds.length > 1 && (
        <div className="cat-filter lib-kinds" role="tablist">
          <button role="tab" className={!kind ? 'on' : ''} onClick={() => setKind(null)}>{t('libFilterAll')}</button>
          {usedKinds.map((k) => (
            <button key={k} role="tab" className={kind === k ? 'on' : ''} onClick={() => setKind(kind === k ? null : k)}>
              <HabitIcon icon={KIND_SPRITE[k]} size={11} />{kindLabel(k)}
            </button>
          ))}
        </div>
      )}

      {doing.length > 0 && (
        <section className="lib-sec">
          <h2>{t('libDoing')} <span className="count">{num(doing.length)}</span></h2>
          <div className="lib-rows">
            {doing.map((item) => {
              const p = progressOf(item, progress)
              const lk = look(item, categories)
              const canLog = trackOf(item) !== 'none'
              return (
                <article key={item.id} className="lib-row" style={tint(lk.color)}>
                  <button className="lib-row-main" onClick={() => onOpen(item.id)}>
                    <Tile icon={lk.icon} color={lk.color} size={44} />
                    <span className="lib-row-text">
                      <b dir="auto">{item.title}</b>
                      <small>
                        {amountText(item, p) || kindLabel(item.kind)}
                        {p.pct !== null && <em>{pctText(p.pct)}</em>}
                      </small>
                      {p.pct !== null && <Bar pct={p.pct} color={lk.color} />}
                    </span>
                  </button>
                  {canLog && (
                    <button className="lib-row-log" onClick={() => onLog(item.id)} aria-label={t('libLog')} title={t('libLog')}>
                      <Plus size={18} />
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}

      <section className="lib-sec">
        <div className="seg lib-lists">
          <button className={list === 'someday' ? 'on' : ''} onClick={() => setList('someday')}>{t('libSomeday')} <small>{num(someday.length)}</small></button>
          <button className={list === 'done' ? 'on' : ''} onClick={() => setList('done')}>{t('libDone')} <small>{num(done.length)}</small></button>
        </div>
        {rows.length
          ? <div className="lib-list">{rows.map((i) => <Row key={i.id} item={i} />)}</div>
          : <p className="empty small">{query || kind ? t('libNoMatch') : list === 'someday' ? t('libSomedayEmpty') : t('libDoneEmpty')}</p>}
      </section>
      <div style={{ height: 20 }} />
    </main>
  )
}

/* ------------------------------------------------------- Add / edit sheet */

/** Add or edit an item: what it is, how progress is measured, and its look. */
export function ItemSheet({ item, categories, cal, onCreateCategory, onClose, onSave }: {
  cal: CalendarMode
  item?: LibItem
  categories: Category[]
  onCreateCategory: (name: string) => string
  onClose: () => void
  onSave: (it: Partial<LibItem> & Pick<LibItem, 'title'>) => void
}) {
  const editing = !!item
  const [title, setTitle] = useState(item?.title ?? '')
  const [url, setUrl] = useState(item?.url ?? '')
  const [kind, setKind] = useState<ItemKind>(item?.kind ?? 'book')
  const [kindTouched, setKindTouched] = useState(editing)
  const [track, setTrack] = useState<Track>(item ? trackOf(item) : KIND_TRACK.book)
  const [total, setTotal] = useState(item?.total ? String(item.total) : '')
  const [unit, setUnit] = useState<ItemUnit>(item?.unit ?? 'page')
  const [groups, setGroups] = useState(1)
  const [per, setPer] = useState(10)
  const [status, setStatus] = useState<ItemStatus>(item?.status ?? 'someday')
  const [icon, setIcon] = useState<string | undefined>(item?.icon)
  const [categoryId, setCategoryId] = useState<string | undefined>(item?.categoryId)
  const [more, setMore] = useState(false)
  const [due, setDue] = useState<string | undefined>(item?.dueDate)
  const [picking, setPicking] = useState(false)
  const shown = look({ kind, icon, categoryId }, categories)
  const hasParts = !!item?.parts?.length

  const applyKind = (k: ItemKind) => {
    setKind(k)
    if (!hasParts) setTrack(KIND_TRACK[k])
    if (KIND_UNIT[k]) setUnit(KIND_UNIT[k]!)
  }
  const pickKind = (k: ItemKind) => { setKindTouched(true); applyKind(k) }
  const guess = (v: string) => { const g = guessKind(v); if (g && !kindTouched) applyKind(g) }
  // A link pasted into the title moves to the link field and hints at the kind.
  const onTitle = (v: string) => {
    if (looksLikeUrl(v)) { setUrl(normUrl(v)); setTitle(''); guess(v) } else setTitle(v)
  }
  const finalTitle = title.trim() || hostOf(url)

  const save = () => {
    if (!finalTitle) return
    const base: Partial<LibItem> & Pick<LibItem, 'title'> = {
      id: item?.id, kind, title: finalTitle, url: url.trim() ? normUrl(url) : undefined, icon, categoryId, status,
      dueDate: status === 'someday' ? due : undefined,
    }
    if (track === 'amount') onSave({ ...base, total: Number(total) > 0 ? Math.round(Number(total)) : undefined, unit, parts: undefined })
    else if (track === 'steps') {
      if (hasParts) onSave({ ...base, total: undefined })
      else {
        const nested = kind === 'series' && groups > 1
        const parts: Part[] = nested
          ? Array.from({ length: groups }, (_, s) => ({
            id: uid(), title: t('libSeason', { n: s + 1 }),
            children: Array.from({ length: per }, (_, e) => ({ id: uid(), title: t('libEpisode', { n: e + 1 }) })),
          }))
          : Array.from({ length: per }, (_, e) => ({ id: uid(), title: t(kind === 'series' ? 'libEpisode' : 'libStepN', { n: e + 1 }) }))
        onSave({ ...base, parts, total: undefined })
      }
    } else onSave({ ...base, total: undefined, parts: undefined })
  }

  return (
    <div className="sheet-bg lib-sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b>{editing ? t('libEdit') : t('libAdd')}</b>
          <button className="lib-head-tile" onClick={() => setMore(!more)} aria-label={t('libLook')}><Tile icon={shown.icon} color={shown.color} size={40} /></button>
        </div>

        <input autoFocus={!editing} value={title} onChange={(e) => onTitle(e.target.value)} placeholder={t('libTitlePh')} dir="auto" />
        <input className="lib-url-in" value={url} onChange={(e) => { setUrl(e.target.value); guess(e.target.value) }}
          placeholder={t('libLinkPh')} inputMode="url" dir="ltr" />

        <div className="chips lib-kind-pick scroll-row">
          {KINDS.map((k) => (
            <button key={k} className={`chip ${kind === k ? 'sel' : ''}`} onClick={() => pickKind(k)}>
              <HabitIcon icon={KIND_SPRITE[k]} size={12} />{kindLabel(k)}
            </button>
          ))}
        </div>

        <div className="lbl-row">
          <label className="lbl">{t('libTrack')}</label>
          <div className="seg mini">
          {(['amount', 'steps', 'none'] as Track[]).map((tr) => (
            <button key={tr} className={track === tr ? 'on' : ''} onClick={() => setTrack(tr)}>
              {t(tr === 'amount' ? 'libTrackAmount' : tr === 'steps' ? 'libTrackSteps' : 'libTrackNone')}
            </button>
          ))}
          </div>
        </div>
        {track === 'amount' && (
          <div className="lib-total">
            <input type="number" inputMode="numeric" min={1} value={total} onChange={(e) => setTotal(e.target.value)} placeholder={t('libTotalPh')} />
            <div className="seg">
              {UNITS.map((u) => <button key={u} className={unit === u ? 'on' : ''} onClick={() => setUnit(u)}>{unitLabel(u)}</button>)}
            </div>
          </div>
        )}
        {track === 'steps' && (hasParts
          ? <p className="date-hint">{t('libStepsOnPage')}</p>
          : (
            <div className="lib-gen">
              {kind === 'series' && <div className="row">{t('libSeasons')} <Mini value={groups} min={1} max={30} onChange={setGroups} /></div>}
              <div className="row">{t(kind === 'series' ? 'libEps' : 'libStepsCount')} <Mini value={per} min={1} max={200} onChange={setPer} /></div>
            </div>
          ))}

        {(!editing || item?.status === 'someday') && (
          <WhenPick status={status} due={due} cal={cal} picking={picking} setPicking={setPicking}
            onChange={(st, d) => { setStatus(st); setDue(d) }} />
        )}

        <button className="lib-more" onClick={() => setMore(!more)} aria-expanded={more}>
          <span><Tile icon={shown.icon} color={shown.color} size={24} />{t('libLook')}</span>
          <ChevronDown size={15} className={more ? 'flip' : ''} />
        </button>
        {more && (
          <div className="lib-look">
            <IconPicker value={shown.icon} onChange={(i) => i && setIcon(i)} color={shown.color} />
            <label className="lbl">{t('category')}</label>
            <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} onCreate={onCreateCategory} />
          </div>
        )}

        <button className="primary" disabled={!finalTitle} onClick={save}>{editing ? t('saveChanges') : t('libSave')}</button>
      </div>
    </div>
  )
}

/**
 * One row for "when": start now, or keep for later with an optional date
 * (next week, next month, or any day from the calendar).
 */
function WhenPick({ status, due, onChange, cal, picking, setPicking }: {
  status: ItemStatus; due?: string; onChange: (s: ItemStatus, due?: string) => void
  cal: CalendarMode; picking: boolean; setPicking: (v: boolean) => void
}) {
  const tday = today()
  const week = toKey(addDays(tday, 7))
  const month = toKey(addDays(tday, 30))
  const later = status === 'someday'
  const custom = later && !!due && due !== week && due !== month
  const pick = (st: ItemStatus, d?: string) => { onChange(st, d); setPicking(false) }
  return (
    <>
      <label className="lbl">{t('libWhen')}</label>
      <div className="chips scroll-row">
        <button className={`chip ${status === 'doing' ? 'sel' : ''}`} onClick={() => pick('doing')}><Play size={12} />{t('libWhenNow')}</button>
        <button className={`chip ${later && !due ? 'sel' : ''}`} onClick={() => pick('someday')}>{t('sSomeday')}</button>
        <button className={`chip ${later && due === week ? 'sel' : ''}`} onClick={() => pick('someday', week)}>{t('libDueWeek')}</button>
        <button className={`chip ${later && due === month ? 'sel' : ''}`} onClick={() => pick('someday', month)}>{t('libDueMonth')}</button>
        <button className={`chip ${custom ? 'sel' : ''}`} onClick={() => setPicking(!picking)} aria-expanded={picking}>
          <CalendarDays size={14} />{custom ? shortDate(fromKey(due!), cal) : t('dPick')}
        </button>
      </div>
      {picking && <DatePicker value={due ?? toKey(tday)} cal={cal} minDate={toKey(tday)} onChange={(k) => pick('someday', k)} />}
      {later && due && !picking && <p className="date-hint">{shortDate(fromKey(due), cal)} · {dueText(due)}</p>}
    </>
  )
}

/** "in 3 days", "today", "2 days late". */
function dueText(k: string) {
  const n = diffDays(fromKey(k), today())
  return n === 0 ? t('libDueToday') : n > 0 ? t('libDueIn', { n: num(n) }) : t('libDueLate', { n: num(-n) })
}

function DueTag({ date, cal }: { date: string; cal: CalendarMode }) {
  const n = diffDays(fromKey(date), today())
  return (
    <span className={`lib-due ${n < 0 ? 'late' : n <= 7 ? 'soon' : ''}`} title={shortDate(fromKey(date), cal)}>
      <CalendarDays size={11} />{n > 30 || n < -30 ? shortDate(fromKey(date), cal) : dueText(date)}
    </span>
  )
}

function Mini({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <span className="stepper">
      <button onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <b>{num(value)}</b>
      <button onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </span>
  )
}

/* ---------------------------------------------------------------- Log sheet */

const QUICK: Record<ItemUnit, number[]> = { page: [5, 10, 20, 50], minute: [10, 15, 30, 60], section: [1, 2, 3], episode: [1, 2, 3] }

/** Small sheet for logging progress: an amount or a position, or ticking the next steps. Finishing shows a trophy. */
export function LogSheet({ item, store, onClose }: { item: LibItem; store: Store; onClose: () => void }) {
  const p = progressOf(item, store.data.progress)
  const lk = look(item, store.data.categories)
  const [mode, setMode] = useState<'add' | 'set'>('add')
  const [val, setVal] = useState('')
  const [note, setNote] = useState('')
  const [finished, setFinished] = useState(false)
  const unit = item.unit ?? 'page'
  const n = Number(val) || 0
  const stepped = !!item.parts?.length
  /** Every step, with its season name when nested, so done ones can be seen and unticked too. */
  const steps = useMemo(() => (item.parts ?? []).flatMap((x) => (x.children?.length ? x.children.map((k) => ({ ...k, group: x.title })) : [{ ...x, group: '' }])), [item.parts])
  const remaining = item.total !== undefined ? Math.max(0, item.total - p.done) : undefined
  const after = mode === 'add' ? p.done + n : n
  const afterPct = item.total ? Math.min(1, after / item.total) : null

  const save = () => {
    if (mode === 'add' ? n <= 0 : val === '') return
    store.logProgress(item.id, mode, n, { note })
    if (item.total && after >= item.total) setFinished(true)
    else onClose()
  }
  const tick = (id: string) => {
    const parts = togglePart(item.parts!, id)
    store.setParts(item.id, parts)
    if (leaves(parts).every((x) => x.done)) setFinished(true)
  }

  if (finished) {
    return (
      <div className="sheet-bg lib-sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="sheet lib-finish">
          <div className="grab" />
          <span className="lib-finish-burst"><Trophy size={30} /></span>
          <Tile icon={lk.icon} color={lk.color} size={84} />
          <b>{t('libCongrats')}</b>
          <span dir="auto">{item.title}</span>
          <button className="primary" onClick={onClose}>{t('libNice')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="sheet-bg lib-sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b dir="auto" className="lib-log-title">{item.title}</b>
          <Tile icon={lk.icon} color={lk.color} size={40} />
        </div>

        <div className="lib-log-head">
          <span>{amountText(item, p) || t('libLog')}</span>
          {p.pct !== null && <Bar pct={stepped ? p.pct : afterPct ?? p.pct} color={lk.color} thick />}
        </div>

        {stepped ? (
          <>
            <label className="lbl">{t('libParts')}</label>
            {steps.every((x) => x.done) && <p className="muted small">{t('libAllSteps')}</p>}
            <div className="lib-steps">
              {steps.map((x) => (
                <button key={x.id} className={`lib-part ${x.done ? 'is-done' : ''}`} onClick={() => tick(x.id)}
                  ref={(el) => { if (el && x.id === steps.find((y) => !y.done)?.id) el.scrollIntoView({ block: 'nearest' }) }}>
                  <span className={`cell ${x.done ? 'done' : 'todo'}`} style={x.done ? { background: lk.color } : undefined}>{x.done && <Check size={14} strokeWidth={3} />}</span>
                  <span dir="auto">{x.title}</span>
                  {x.group && <small className="muted">{x.group}</small>}
                </button>
              ))}
            </div>
            <button className="primary" onClick={onClose}>{t('libDoneBtn')}</button>
          </>
        ) : (
          <>
            <div className="seg wide">
              <button className={mode === 'add' ? 'on' : ''} onClick={() => { setMode('add'); setVal('') }}>{t('libLogAdd')}</button>
              <button className={mode === 'set' ? 'on' : ''} onClick={() => { setMode('set'); setVal(String(p.done)) }}>{t('libLogSet')}</button>
            </div>
            <div className="lib-amount">
              <button onClick={() => setVal(String(Math.max(0, n - 1)))} aria-label="-">−</button>
              <input type="number" inputMode="numeric" autoFocus value={val} onChange={(e) => setVal(e.target.value)} placeholder="0" />
              <button onClick={() => setVal(String(n + 1))} aria-label="+">+</button>
              <span>{unitLabel(unit)}</span>
            </div>
            {mode === 'add' && (
              <div className="chips lib-quick">
                {QUICK[unit].map((q) => (
                  <button key={q} className="chip" onClick={() => setVal(String(n + q))}><bdi dir="ltr">+{num(q)}</bdi></button>
                ))}
                {remaining ? <button className="chip" onClick={() => setVal(String(remaining))}>{t('libToEnd', { n: remaining })}</button> : null}
              </div>
            )}
            {mode === 'add' && n > 0 && item.total ? <p className="date-hint">{t('libAfter', { a: Math.min(after, item.total), b: item.total })}</p> : null}
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('libNoteOpt')} dir="auto" className="lib-log-note" />
            <button className="primary" disabled={mode === 'add' ? n <= 0 : val === ''} onClick={save}>{t('libSave')}</button>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------- Link picker */

/** Pick which existing habits and tasks go with an item. */
function LinkPicker({ item, store, onClose }: { item: LibItem; store: Store; onClose: () => void }) {
  const { habits, reminders } = store.data
  const tasks = reminders.filter((r) => !(r.repeat === 'none' && r.done) || item.taskIds?.includes(r.id))
  const [tab, setTab] = useState<'habits' | 'tasks'>('habits')
  const Check1 = ({ on }: { on: boolean }) => (
    <span className={`cell ${on ? 'done' : 'todo'}`} style={on ? { background: 'var(--accent)' } : undefined}>{on && <Check size={14} strokeWidth={3} />}</span>
  )
  return (
    <div className="sheet-bg lib-sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b>{t('libLinkPick')}</b>
          <span style={{ width: 36 }} />
        </div>
        <div className="seg wide">
          <button className={tab === 'habits' ? 'on' : ''} onClick={() => setTab('habits')}>{t('habitsH')} <small>{num(item.habitIds?.length ?? 0)}</small></button>
          <button className={tab === 'tasks' ? 'on' : ''} onClick={() => setTab('tasks')}>{t('remTab')} <small>{num(item.taskIds?.length ?? 0)}</small></button>
        </div>
        <div className="lib-pick">
          {tab === 'habits' && habits.map((h: Habit) => {
            const on = !!item.habitIds?.includes(h.id)
            return (
              <button key={h.id} className={`lib-pick-row ${on ? 'on' : ''}`} onClick={() => store.toggleLink(item.id, 'habit', h.id)}>
                <span className="badge" style={{ background: h.color + '30', color: h.color }}><HabitIcon icon={h.icon} size={18} /></span>
                <span dir="auto">{h.name}</span>
                <Check1 on={on} />
              </button>
            )
          })}
          {tab === 'tasks' && tasks.map((r: Reminder) => {
            const on = !!item.taskIds?.includes(r.id)
            return (
              <button key={r.id} className={`lib-pick-row ${on ? 'on' : ''}`} onClick={() => store.toggleLink(item.id, 'task', r.id)}>
                <span className="badge rem-tile">{r.icon ? <HabitIcon icon={r.icon} size={18} /> : <ListTodo size={17} />}</span>
                <span dir="auto">{r.title}</span>
                <Check1 on={on} />
              </button>
            )
          })}
          {tab === 'tasks' && !tasks.length && <p className="muted small">{t('remEmpty')}</p>}
        </div>
        <button className="primary" onClick={onClose}>{t('libDoneBtn')}</button>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- Item page */

type ItemTab = 'steps' | 'links' | 'notes'

/**
 * Full page for one item: a compact header with progress, then tabs for its steps, the habits and tasks
 * that go with it (existing or new), and notes with history. Editing what the item is uses the add sheet.
 */
export function ItemPage({ item, store, onBack, onLog, onEdit, onNewHabit, onNewTask, onOpenHabit }: {
  item: LibItem; store: Store; onBack: () => void; onLog: () => void; onEdit: () => void
  onNewHabit: () => void; onNewTask: () => void; onOpenHabit: (id: string) => void
}) {
  const { habits, reminders, progress, categories } = store.data
  const cal = store.data.settings.calendar
  const p = progressOf(item, progress)
  const lk = look(item, categories)
  const logs = progress.filter((l) => l.itemId === item.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)
  const track = trackOf(item)
  const [tab, setTab] = useState<ItemTab>(track === 'steps' ? 'steps' : 'links')
  const [confirmDel, setConfirmDel] = useState(false)
  const [linking, setLinking] = useState(false)
  const [newPart, setNewPart] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const Back = isRtl() ? ChevronRight : ChevronLeft
  const set = (patch: Partial<LibItem>) => store.upsertItem({ id: item.id, title: item.title, ...patch })
  const linkedHabits = habits.filter((h) => item.habitIds?.includes(h.id))
  const linkedTasks = reminders.filter((r) => item.taskIds?.includes(r.id))
  const cat = categories.find((c) => c.id === item.categoryId)
  const tabs: ItemTab[] = track === 'steps' ? ['steps', 'links', 'notes'] : ['links', 'notes']

  const addPart = (parentId?: string) => {
    const parts = item.parts ?? []
    const title = parentId
      ? t('libEpisode', { n: (parts.find((x) => x.id === parentId)?.children?.length ?? 0) + 1 })
      : newPart.trim()
    if (!title) return
    const part: Part = { id: uid(), title }
    store.setParts(item.id, parentId ? parts.map((x) => (x.id === parentId ? { ...x, children: [...(x.children ?? []), part] } : x)) : [...parts, part])
    if (!parentId) setNewPart('')
  }
  const removePart = (id: string) => {
    const strip = (list: Part[]): Part[] => list.filter((x) => x.id !== id).map((x) => (x.children ? { ...x, children: strip(x.children) } : x))
    store.setParts(item.id, strip(item.parts ?? []))
  }

  const Step = ({ x, nested }: { x: Part; nested?: boolean }) => {
    const kids = x.children ?? []
    // The first unfinished season starts open.
    const firstOpen = !nested && (item.parts ?? []).find((y) => !partDone(y))?.id === x.id
    const isOpen = open[x.id] ?? firstOpen
    const d = partDone(x)
    return (
      <div className="lib-step">
        <div className="lib-part-row">
          <button className={`lib-part ${d ? 'is-done' : ''}`} onClick={() => store.setParts(item.id, togglePart(item.parts!, x.id))}>
            <span className={`cell ${d ? 'done' : 'todo'}`} style={d ? { background: lk.color } : undefined}>{d && <Check size={14} strokeWidth={3} />}</span>
            <span dir="auto">{x.title}</span>
            {kids.length > 0 && <small className="muted">{num(kids.filter(partDone).length)}/{num(kids.length)}</small>}
          </button>
          {kids.length > 0
            ? <button className="icon-btn" onClick={() => setOpen({ ...open, [x.id]: !isOpen })} aria-expanded={isOpen}><ChevronDown size={16} className={isOpen ? 'flip' : ''} /></button>
            : <button className="icon-btn lib-part-x" onClick={() => removePart(x.id)} aria-label="remove"><X size={14} /></button>}
        </div>
        {kids.length > 0 && isOpen && (
          <div className="lib-kids">
            {kids.map((k) => <Step key={k.id} x={k} nested />)}
            <button className="chip ghost-chip" onClick={() => addPart(x.id)}><Plus size={13} />{t('libEpisode', { n: kids.length + 1 })}</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="journal-page lib-page" role="dialog" aria-label={item.title} style={tint(lk.color)}>
      <header className="journal-top">
        <button className="journal-back" onClick={onBack}><Back size={20} />{t('libTab')}</button>
        <span className="lib-top-actions">
          <button className="icon-btn" onClick={onEdit} aria-label={t('edit')}><Pencil size={16} /></button>
          {confirmDel
            ? <button className="journal-del sure" onClick={() => { store.deleteItem(item.id); onBack() }}>{t('deleteSure')}</button>
            : <button className="journal-del" onClick={() => setConfirmDel(true)} aria-label={t('libDelete')}><Trash2 size={17} /></button>}
        </span>
      </header>

      <div className="lib-scroll">
        <div className="lib-hero">
          <button onClick={onEdit} className="lib-hero-tile" aria-label={t('libLook')}><Tile icon={lk.icon} color={lk.color} size={64} /></button>
          <div className="lib-hero-text">
            <h1 dir="auto">{item.title}</h1>
            <span className="lib-hero-meta">
              <span>{kindLabel(item.kind)}</span>
              {item.status === 'someday' && item.dueDate && <DueTag date={item.dueDate} cal={store.data.settings.calendar} />}
              {cat && <span className="cat-tag"><i className="cat-dot" style={{ background: cat.color }} />{cat.name}</span>}
              {item.url && <a className="lib-link" href={item.url} target="_blank" rel="noreferrer noopener"><ExternalLink size={12} />{hostOf(item.url)}</a>}
            </span>
          </div>
        </div>

        <section className="lib-progress">
          {track !== 'none' && (
            <div className="lib-progress-top">
              <b>{p.pct !== null ? pctText(p.pct) : num(p.done)}</b>
              <span>{amountText(item, p) || t('libNoTotal')}</span>
              {item.status !== 'done' && <button className="lib-log-btn" onClick={onLog}><Plus size={15} />{t('libLog')}</button>}
            </div>
          )}
          {track !== 'none' && p.pct !== null && <Bar pct={p.pct} color={lk.color} thick />}
          <div className="seg lib-status">
            {(['someday', 'doing', 'done'] as ItemStatus[]).map((s) => (
              <button key={s} className={item.status === s ? 'on' : ''}
                onClick={() => set({ status: s, doneAt: s === 'done' ? Date.now() : undefined })}>{statusLabel(s)}</button>
            ))}
          </div>
        </section>

        <div className="lib-tabs" role="tablist">
          {tabs.map((tb) => (
            <button key={tb} role="tab" aria-selected={tab === tb} className={tab === tb ? 'on' : ''} onClick={() => setTab(tb)}>
              {t(tb === 'steps' ? 'libParts' : tb === 'links' ? 'libLinked' : 'libNotesTab')}
              {tb === 'links' && linkedHabits.length + linkedTasks.length > 0 && <small>{num(linkedHabits.length + linkedTasks.length)}</small>}
              {tb === 'notes' && logs.length > 0 && <small>{num(logs.length)}</small>}
            </button>
          ))}
        </div>

        {tab === 'steps' && (
          <div className="lib-parts">
            {(item.parts ?? []).map((x) => <Step key={x.id} x={x} />)}
            <form className="task-quick" onSubmit={(e) => { e.preventDefault(); addPart() }}>
              <Plus size={18} />
              <input value={newPart} onChange={(e) => setNewPart(e.target.value)} placeholder={t('libPartPh')} dir="auto" enterKeyHint="done" />
              {newPart.trim() && <button type="submit" className="chip sel">{t('add')}</button>}
            </form>
          </div>
        )}

        {tab === 'links' && (
          <div className="lib-linked">
            {!linkedHabits.length && !linkedTasks.length && <p className="muted small lib-linked-hint">{t('libLinkedHint')}</p>}
            {linkedHabits.map((h) => (
              <div key={h.id} className="lib-linked-row">
                <button className="lib-linked-main" onClick={() => onOpenHabit(h.id)}>
                  <span className="badge" style={{ background: h.color + '30', color: h.color }}><HabitIcon icon={h.icon} size={18} /></span>
                  <span><b dir="auto">{h.name}</b><small>{t('libSubHabit')}</small></span>
                </button>
                <button className="icon-btn" onClick={() => store.toggleLink(item.id, 'habit', h.id, false)} aria-label="unlink"><X size={14} /></button>
              </div>
            ))}
            {linkedTasks.map((r) => (
              <div key={r.id} className={`lib-linked-row ${r.repeat === 'none' && r.done ? 'is-done' : ''}`}>
                <span className="lib-linked-main">
                  <span className="badge rem-tile">{r.icon ? <HabitIcon icon={r.icon} size={18} /> : <ListTodo size={17} />}</span>
                  <span><b dir="auto">{r.title}</b><small>{t('libSubTask')}{r.repeat === 'none' ? ' · ' + shortDate(fromKey(r.date), cal) : ''}</small></span>
                </span>
                <button className="icon-btn" onClick={() => store.toggleLink(item.id, 'task', r.id, false)} aria-label="unlink"><X size={14} /></button>
              </div>
            ))}
            <div className="lib-linked-new">
              <button onClick={onNewHabit}><Sparkles size={15} />{t('libNewHabit')}</button>
              <button onClick={onNewTask}><ListTodo size={15} />{t('libNewTask')}</button>
              <button onClick={() => setLinking(true)}><Plus size={15} />{t('libLinkPick')}</button>
            </div>
          </div>
        )}

        {tab === 'notes' && (
          <>
            <textarea rows={4} dir="auto" value={item.note ?? ''} onChange={(e) => set({ note: e.target.value })} placeholder={t('libNotesPh')} />
            {logs.length > 0 && (
              <>
                <label className="lbl">{t('libHistory')}</label>
                <div className="lib-history">
                  {logs.map((l) => (
                    <div key={l.id} className="lib-log">
                      <span className="lib-log-date">{shortDate(fromKey(l.date), cal)}</span>
                      <b><bdi dir="ltr">{l.amount > 0 ? '+' : ''}{num(l.amount)}</bdi> {unitLabel(item.unit)}</b>
                      {l.note && <span className="muted lib-log-note-t" dir="auto">{l.note}</span>}
                      <button className="icon-btn" onClick={() => store.deleteLog(l.id)} aria-label="delete"><X size={14} /></button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        <div style={{ height: 40 }} />
      </div>

      {linking && <LinkPicker item={item} store={store} onClose={() => setLinking(false)} />}
    </div>
  )
}
