import { useMemo, useState, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, ListTodo, Plus, Trash2, X } from './lib/ui-icons'
import type { AppData, Category, Habit, ItemKind, ItemStatus, ItemUnit, LibItem, Part, ProgressLog } from './types'
import { HabitIcon } from './lib/icons'
import { CategoryPicker, IconPicker } from './parts'
import { fromKey, shortDate } from './lib/date'
import { isRtl, num, t, type TKey } from './lib/i18n'
import {
  KIND_UNIT, KINDS, UNITS, guessKind, hostOf, leaves, looksLikeUrl, normUrl, partDone, progressOf, togglePart, type Progress,
} from './lib/library'
import { uid, type useStore } from './lib/store'

type Store = ReturnType<typeof useStore>

const LOOK_COLORS = ['#8fae84', '#6fa3a0', '#7f9cc2', '#a092c4', '#d4919c', '#d39b76', '#c9a85c', '#9a958c']
const KIND_COLOR: Record<ItemKind, string> = {
  book: '#c9a85c', course: '#7f9cc2', series: '#a092c4', movie: '#d4919c', video: '#d39b76', trip: '#6fa3a0', link: '#9a958c', custom: '#8fae84',
}
const kindLabel = (k: ItemKind) => t(('k' + k[0].toUpperCase() + k.slice(1)) as TKey)
const unitLabel = (u?: ItemUnit) => (u ? t(('u' + u[0].toUpperCase() + u.slice(1)) as TKey) : '')
const statusLabel = (s: ItemStatus) => t(s === 'someday' ? 'sSomeday' : s === 'doing' ? 'sDoing' : 'sDone')

/** "120 / 320 pages", "3 / 16", or nothing when there is no target. */
function amountText(item: LibItem, p: Progress) {
  if (p.total === undefined) return p.done ? `${num(p.done)} ${unitLabel(item.unit)}`.trim() : ''
  return `${num(p.done)} / ${num(p.total)} ${item.parts?.length ? '' : unitLabel(item.unit)}`.trim()
}

/** Circular progress; the middle shows the percentage or the kind's icon. */
function MiniRing({ pct, size, color, children }: { pct: number | null; size: number; color: string; children?: ReactNode }) {
  const stroke = Math.max(4, size / 9)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="lib-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        {pct !== null && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.2,.8,.2,1)' }} />
        )}
      </svg>
      <span className="lib-ring-in">{children}</span>
    </span>
  )
}

/** Compact kind icon for the Today row. */
export const KindMini = ({ item, cats }: { item: LibItem; cats: Category[] }) => { const l = look(item, cats); return <KindTile icon={l.icon} color={l.color} size={40} /> }

/** Small tag naming the library item linked to a habit or task; empty when there is none. */
export function LinkedItems({ items, logs, cats, onOpen }: { items: LibItem[]; logs: ProgressLog[]; cats: Category[]; onOpen?: (id: string) => void }) {
  if (!items.length) return null
  return (
    <>
      {items.map((it) => {
        const lk = look(it, cats)
        const pct = progressOf(it, logs).pct
        return (
          <span key={it.id} className="lib-tag" style={{ background: lk.color + '24', color: lk.color }}
            onClick={onOpen ? (e) => { e.stopPropagation(); onOpen(it.id) } : undefined}>
            <HabitIcon icon={lk.icon} size={11} />
            <span dir="auto">{it.title}</span>
            {pct !== null && <em>{num(Math.round(pct * 100))}%</em>}
          </span>
        )
      })}
    </>
  )
}

export const progressLabel = (item: LibItem, logs: ProgressLog[]) => {
  const p = progressOf(item, logs)
  return p.pct === null ? amountText(item, p) : `${num(Math.round(p.pct * 100))}% · ${amountText(item, p)}`
}

/** Pixel icon each kind starts with, until the user picks another. */
const KIND_SPRITE: Record<ItemKind, string> = {
  book: 's:book', course: 's:study', series: 's:ticket', movie: 's:ticket', video: 's:camera', trip: 's:suitcase', link: 's:document', custom: 's:plant',
}

/** Icon and colour of an item: its own pick, else its category's colour, else the kind's default. */
export function look(item: Pick<LibItem, 'kind' | 'icon' | 'categoryId'>, cats: Category[] = []) {
  const cat = cats.find((c) => c.id === item.categoryId)
  return { icon: item.icon ?? KIND_SPRITE[item.kind], color: cat?.color ?? KIND_COLOR[item.kind] }
}

const KindTile = ({ icon, color, size = 44 }: { icon: string; color: string; size?: number }) => (
  <span className="lib-tile" style={{ width: size, height: size, background: color + '30', color }}>
    <HabitIcon icon={icon} size={size * 0.6} />
  </span>
)

/* ------------------------------------------------------------ Library tab */

export function LibraryScreen({ store, onOpen, onAdd, onLog }: {
  store: Store; onOpen: (id: string) => void; onAdd: () => void; onLog: (id: string) => void
}) {
  const { items, progress } = store.data
  const [kind, setKind] = useState<ItemKind | null>(null)
  const [showDone, setShowDone] = useState(false)
  const shown = items.filter((i) => !kind || i.kind === kind)
  const doing = shown.filter((i) => i.status === 'doing')
  const someday = shown.filter((i) => i.status === 'someday')
  const done = shown.filter((i) => i.status === 'done')
  const usedKinds = KINDS.filter((k) => items.some((i) => i.kind === k))

  const Row = ({ item }: { item: LibItem }) => {
    const p = progressOf(item, progress)
    const lk = look(item, store.data.categories)
    const host = hostOf(item.url)
    const canLog = item.status !== 'done' && (item.parts?.length || item.total)
    return (
      <article className="lib-row">
        <button className="lib-row-main" onClick={() => onOpen(item.id)}>
          <KindTile icon={lk.icon} color={lk.color} />
          <span className="lib-row-body">
            <b dir="auto">{item.title}</b>
            <span>
              {kindLabel(item.kind)}
              {amountText(item, p) && <> · {amountText(item, p)}</>}
              {!amountText(item, p) && host && <> · {host}</>}
            </span>
            {p.pct !== null && item.status !== 'someday' && (
              <span className="lib-bar"><i style={{ width: `${p.pct * 100}%`, background: lk.color }} /></span>
            )}
          </span>
        </button>
        {canLog && (
          <button className="lib-plus" onClick={() => onLog(item.id)} aria-label={t('libLog')}><Plus size={18} /></button>
        )}
      </article>
    )
  }

  return (
    <main className="screen">
      <header className="plain-head lib-head">
        <h1>{t('libTab')}</h1>
        <button className="chip sel" onClick={onAdd}><Plus size={14} />{t('add')}</button>
      </header>

      {items.length === 0 && <button className="empty" onClick={onAdd}>{t('libEmpty')}</button>}

      {usedKinds.length > 1 && (
        <div className="cat-filter lib-kinds" role="tablist">
          <button role="tab" className={!kind ? 'on' : ''} onClick={() => setKind(null)}>{t('libFilterAll')}</button>
          {usedKinds.map((k) => (
            <button key={k} role="tab" className={kind === k ? 'on' : ''} onClick={() => setKind(kind === k ? null : k)}>{kindLabel(k)}</button>
          ))}
        </div>
      )}

      {doing.length > 0 && (
        <section className="lib-sec">
          <h2>{t('libDoing')}</h2>
          <div className="lib-doing">
            {doing.map((item) => {
              const p = progressOf(item, progress)
              const lk = look(item, store.data.categories)
              return (
                <article key={item.id} className="lib-card" style={{ '--ic': lk.color } as React.CSSProperties}>
                  <button className="lib-card-main" onClick={() => onOpen(item.id)}>
                    <span className="lib-card-top">
                      <KindTile icon={lk.icon} color={lk.color} size={46} />
                      {p.pct !== null && <b className="lib-pct">{num(Math.round(p.pct * 100))}<small>%</small></b>}
                    </span>
                    <b dir="auto" className="lib-card-title">{item.title}</b>
                    <small>{amountText(item, p) || kindLabel(item.kind)}</small>
                    {p.pct !== null && <span className="lib-bar"><i style={{ width: `${p.pct * 100}%`, background: lk.color }} /></span>}
                  </button>
                  {(item.parts?.length || item.total) && (
                    <button className="lib-card-log" onClick={() => onLog(item.id)}><Plus size={14} />{t('libLog')}</button>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}

      {someday.length > 0 && (
        <section className="lib-sec">
          <h2>{t('libSomeday')}</h2>
          {someday.map((i) => <Row key={i.id} item={i} />)}
        </section>
      )}

      {done.length > 0 && (
        <section className="lib-sec">
          <button className="lib-fold" onClick={() => setShowDone(!showDone)} aria-expanded={showDone}>
            <h2>{t('libDone')} <span className="count">{num(done.length)}</span></h2>
            <ChevronDown size={16} className={showDone ? 'flip' : ''} />
          </button>
          {showDone && done.map((i) => <Row key={i.id} item={i} />)}
        </section>
      )}
      <div style={{ height: 20 }} />
    </main>
  )
}

/* ---------------------------------------------------------------- Add sheet */

/** Quick add: a title or a pasted link, what it is, and optionally how big it is. */
export function ItemAddSheet({ categories, onCreateCategory, onClose, onSave }: {
  categories: Category[]; onCreateCategory: (name: string) => string
  onClose: () => void; onSave: (it: Omit<LibItem, 'id' | 'createdAt'>) => void
}) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [kind, setKind] = useState<ItemKind>('book')
  const [touched, setTouched] = useState(false)
  const [total, setTotal] = useState('')
  const [unit, setUnit] = useState<ItemUnit | undefined>('page')
  const [seasons, setSeasons] = useState(1)
  const [eps, setEps] = useState(10)
  const [status, setStatus] = useState<ItemStatus>('someday')
  /** Own icon pick; until then the icon follows the kind. */
  const [icon, setIcon] = useState<string>()
  const [categoryId, setCategoryId] = useState<string>()
  const shownIcon = icon ?? KIND_SPRITE[kind]
  const shownColor = look({ kind, categoryId }, categories).color

  const pickKind = (k: ItemKind) => { setKind(k); setTouched(true); setUnit(KIND_UNIT[k] ?? (k === 'series' ? 'episode' : undefined)) }
  // A pasted link fills the link field, and the host tells us what it probably is.
  const onTitle = (v: string) => {
    if (looksLikeUrl(v)) {
      setUrl(normUrl(v)); setTitle('')
      const g = guessKind(v)
      if (g && !touched) { setKind(g); setUnit(KIND_UNIT[g] ?? (g === 'series' ? 'episode' : undefined)) }
    } else setTitle(v)
  }
  const onUrl = (v: string) => {
    setUrl(v)
    const g = guessKind(v)
    if (g && !touched) { setKind(g); setUnit(KIND_UNIT[g] ?? (g === 'series' ? 'episode' : undefined)) }
  }

  const stepped = kind === 'series'
  const measured = kind === 'book' || kind === 'course' || kind === 'video' || kind === 'custom'
  const finalTitle = title.trim() || hostOf(url)

  const save = () => {
    if (!finalTitle) return
    const base: Omit<LibItem, 'id' | 'createdAt'> = { kind, title: finalTitle, url: url.trim() ? normUrl(url) : undefined, status, icon, categoryId }
    if (stepped) {
      const parts: Part[] = Array.from({ length: seasons }, (_, s) => ({
        id: uid(), title: t('libSeason', { n: s + 1 }),
        children: Array.from({ length: eps }, (_, e) => ({ id: uid(), title: t('libEpisode', { n: e + 1 }) })),
      }))
      onSave({ ...base, parts })
    } else if (measured && Number(total) > 0) onSave({ ...base, total: Math.round(Number(total)), unit })
    else onSave(base)
  }

  return (
    <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b>{t('libAdd')}</b>
          <KindTile icon={shownIcon} color={shownColor} size={40} />
        </div>

        <input autoFocus value={title} onChange={(e) => onTitle(e.target.value)} placeholder={t('libTitlePh')} dir="auto" />
        <label className="lbl">{t('libLinkOpt')}</label>
        <input value={url} onChange={(e) => onUrl(e.target.value)} placeholder="https://" inputMode="url" dir="ltr" />

        <div className="chips lib-kind-pick">
          {KINDS.map((k) => (
            <button key={k} className={`chip ${kind === k ? 'sel' : ''}`} onClick={() => pickKind(k)}>{kindLabel(k)}</button>
          ))}
        </div>

        <IconPicker value={shownIcon} onChange={(i) => i && setIcon(i)} color={shownColor} />

        <label className="lbl">{t('category')}</label>
        <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} onCreate={onCreateCategory} />

        {measured && (
          <>
            <label className="lbl">{t('libTotal')}</label>
            <div className="lib-total">
              <input type="number" inputMode="numeric" min={1} value={total} onChange={(e) => setTotal(e.target.value)} placeholder={t('libNoTotal')} />
              <div className="chips">
                {UNITS.map((u) => (
                  <button key={u} className={`chip ${unit === u ? 'sel' : ''}`} onClick={() => setUnit(u)}>{unitLabel(u)}</button>
                ))}
              </div>
            </div>
          </>
        )}

        {stepped && (
          <div className="lib-gen">
            <div className="row">{t('libSeasons')} <Mini value={seasons} min={1} max={30} onChange={setSeasons} /></div>
            <div className="row">{t('libEps')} <Mini value={eps} min={1} max={100} onChange={setEps} /></div>
          </div>
        )}

        <label className="lbl">{t('libStatus')}</label>
        <div className="seg wide">
          {(['someday', 'doing'] as ItemStatus[]).map((s) => (
            <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>{statusLabel(s)}</button>
          ))}
        </div>

        <button className="primary" disabled={!finalTitle} onClick={save}>{t('libSave')}</button>
      </div>
    </div>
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

const QUICK: Record<ItemUnit, number[]> = { page: [5, 10, 20, 50], minute: [10, 20, 30, 60], section: [1, 2, 3], episode: [1, 2, 3] }

/** Small sheet for logging progress: an amount (or a position), or ticking the next parts. */
export function LogSheet({ item, store, onClose }: { item: LibItem; store: Store; onClose: () => void }) {
  const p = progressOf(item, store.data.progress)
  const [mode, setMode] = useState<'add' | 'set'>('add')
  const [val, setVal] = useState('')
  const [note, setNote] = useState('')
  const unit = item.unit ?? 'page'
  const n = Number(val)
  const next = useMemo(() => leaves(item.parts).filter((x) => !x.done).slice(0, 5), [item.parts])

  const save = () => {
    if (!(n > 0 || (mode === 'set' && val !== ''))) return
    store.logProgress(item.id, mode, n, { note })
    onClose()
  }
  const remaining = item.total !== undefined ? Math.max(0, item.total - p.done) : undefined

  return (
    <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <b dir="auto" className="lib-log-title">{item.title}</b>
          <KindTile icon={look(item, store.data.categories).icon} color={look(item, store.data.categories).color} size={40} />
        </div>
        <p className="muted small lib-log-now">{amountText(item, p) || t('libLog')}</p>

        {item.parts?.length ? (
          <>
            <label className="lbl">{t('libTickNext')}</label>
            {next.length === 0 && <p className="muted">✓</p>}
            {next.map((x) => (
              <button key={x.id} className="lib-part" onClick={() => store.setParts(item.id, togglePart(item.parts!, x.id))}>
                <span className={`cell ${x.done ? 'done' : 'todo'}`} style={x.done ? { background: 'var(--accent)' } : undefined}>
                  {x.done && <Check size={14} strokeWidth={3} />}
                </span>
                <span>{x.title}</span>
              </button>
            ))}
            <button className="primary" onClick={onClose}>{t('libSave')}</button>
          </>
        ) : (
          <>
            <div className="seg wide">
              <button className={mode === 'add' ? 'on' : ''} onClick={() => { setMode('add'); setVal('') }}>{t('libLogAdd')}</button>
              <button className={mode === 'set' ? 'on' : ''} onClick={() => { setMode('set'); setVal(String(p.done)) }}>{t('libLogSet')}</button>
            </div>
            <div className="lib-amount">
              <button onClick={() => setVal(String(Math.max(0, (Number(val) || 0) - 1)))} aria-label="-">−</button>
              <input type="number" inputMode="numeric" autoFocus value={val} onChange={(e) => setVal(e.target.value)} placeholder="0" />
              <button onClick={() => setVal(String((Number(val) || 0) + 1))} aria-label="+">+</button>
              <span>{unitLabel(unit)}</span>
            </div>
            {mode === 'add' && (
              <div className="chips lib-quick">
                {QUICK[unit].map((q) => (
                  <button key={q} className="chip" dir="ltr" onClick={() => setVal(String((Number(val) || 0) + q))}>+{num(q)}</button>
                ))}
                {remaining ? <button className="chip" onClick={() => setVal(String(remaining))}>{num(remaining)} ✓</button> : null}
              </div>
            )}
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('libNoteOpt')} dir="auto" className="lib-log-note" />
            <button className="primary" disabled={mode === 'add' ? !(n > 0) : val === ''} onClick={save}>{t('libSave')}</button>
          </>
        )}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- Item page */

/** Full page for one item: progress, steps, history, link, linked habit and notes. */
export function ItemPage({ item, store, onBack, onLog }: { item: LibItem; store: Store; onBack: () => void; onLog: () => void }) {
  const { habits, progress } = store.data
  const cal = store.data.settings.calendar
  const p = progressOf(item, progress)
  const logs = progress.filter((l) => l.itemId === item.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)
  const [confirmDel, setConfirmDel] = useState(false)
  const [newPart, setNewPart] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const Back = isRtl() ? ChevronRight : ChevronLeft
  const lk = look(item, store.data.categories)
  const color = lk.color
  const [styling, setStyling] = useState(false)
  const tasks = store.data.reminders.filter((r) => !(r.repeat === 'none' && r.done)).slice(0, 12)
  const set = (patch: Partial<LibItem>) => store.upsertItem({ id: item.id, title: item.title, ...patch })

  const addPart = (parentId?: string) => {
    const title = parentId ? t('libEpisode', { n: (item.parts?.find((x) => x.id === parentId)?.children?.length ?? 0) + 1 }) : newPart.trim()
    if (!title) return
    const part: Part = { id: uid(), title }
    const parts = item.parts ?? []
    store.setParts(item.id, parentId
      ? parts.map((x) => (x.id === parentId ? { ...x, children: [...(x.children ?? []), part] } : x))
      : [...parts, part])
    if (!parentId) setNewPart('')
  }

  return (
    <div className="journal-page lib-page" role="dialog" aria-label={item.title}>
      <header className="journal-top">
        <button className="journal-back" onClick={onBack}><Back size={20} />{t('libTab')}</button>
        {confirmDel
          ? <button className="journal-del sure" onClick={() => { store.deleteItem(item.id); onBack() }}>{t('deleteSure')}</button>
          : <button className="journal-del" onClick={() => setConfirmDel(true)} aria-label={t('libDelete')}><Trash2 size={17} /></button>}
      </header>

      <div className="lib-scroll">
        <div className="lib-hero">
          <MiniRing pct={p.pct} size={96} color={color}>
            <button className="lib-hero-tile" onClick={() => setStyling(!styling)} aria-label={t('libLook')}>
              <KindTile icon={lk.icon} color={lk.color} size={64} />
            </button>
          </MiniRing>
          <div className="lib-hero-text">
            <input className="lib-title" dir="auto" value={item.title} onChange={(e) => set({ title: e.target.value })} />
            <span className="muted">{kindLabel(item.kind)}{amountText(item, p) && <> · {amountText(item, p)}</>}</span>
            {item.url && (
              <a className="lib-link" href={item.url} target="_blank" rel="noreferrer noopener"><ExternalLink size={13} />{hostOf(item.url)}</a>
            )}
          </div>
        </div>

        {p.pct !== null && <div className="lib-hero-pct"><b>{num(Math.round(p.pct * 100))}%</b><span className="lib-bar"><i style={{ width: `${p.pct * 100}%`, background: color }} /></span></div>}

        <button className={`chip lib-look-btn ${styling ? 'sel' : ''}`} onClick={() => setStyling(!styling)}>{t('libLook')}</button>

        {styling && (
          <div className="lib-look">
            <IconPicker value={item.icon ?? KIND_SPRITE[item.kind]} color={color} onChange={(i) => i && set({ icon: i })} />
            <label className="lbl">{t('category')}</label>
            <CategoryPicker categories={store.data.categories} value={item.categoryId} onChange={(id) => set({ categoryId: id })}
              onCreate={(name) => store.upsertCategory({ name, color: LOOK_COLORS[store.data.categories.length % LOOK_COLORS.length] })} />
          </div>
        )}

        {item.status !== 'done' && (item.total || item.parts?.length) && (
          <button className="primary slim" onClick={onLog}><Plus size={17} />{t('libLog')}</button>
        )}

        <label className="lbl">{t('libStatus')}</label>
        <div className="seg wide">
          {(['someday', 'doing', 'done'] as ItemStatus[]).map((s) => (
            <button key={s} className={item.status === s ? 'on' : ''}
              onClick={() => set({ status: s, doneAt: s === 'done' ? Date.now() : undefined })}>{statusLabel(s)}</button>
          ))}
        </div>

        {(item.parts || item.kind === 'series' || item.kind === 'course') && (
          <>
            <label className="lbl">{t('libParts')}</label>
            <div className="lib-parts">
              {(item.parts ?? []).map((x) => {
                const kids = x.children ?? []
                const isOpen = open[x.id] ?? false
                return (
                  <div key={x.id} className="lib-part-group">
                    <div className="lib-part-row">
                      <button className="lib-part" onClick={() => store.setParts(item.id, togglePart(item.parts!, x.id))}>
                        <span className={`cell ${partDone(x) ? 'done' : 'todo'}`} style={partDone(x) ? { background: 'var(--accent)' } : undefined}>
                          {partDone(x) && <Check size={14} strokeWidth={3} />}
                        </span>
                        <span>{x.title}</span>
                        {kids.length > 0 && <small className="muted">{num(kids.filter(partDone).length)}/{num(kids.length)}</small>}
                      </button>
                      {kids.length > 0 && (
                        <button className="icon-btn" onClick={() => setOpen({ ...open, [x.id]: !isOpen })} aria-expanded={isOpen}>
                          <ChevronDown size={16} className={isOpen ? 'flip' : ''} />
                        </button>
                      )}
                    </div>
                    {isOpen && (
                      <div className="lib-kids">
                        {kids.map((k) => (
                          <button key={k.id} className="lib-part" onClick={() => store.setParts(item.id, togglePart(item.parts!, k.id))}>
                            <span className={`cell ${k.done ? 'done' : 'todo'}`} style={k.done ? { background: 'var(--accent)' } : undefined}>
                              {k.done && <Check size={14} strokeWidth={3} />}
                            </span>
                            <span>{k.title}</span>
                          </button>
                        ))}
                        <button className="chip ghost-chip" onClick={() => addPart(x.id)}><Plus size={13} />{t('libEpisode', { n: kids.length + 1 })}</button>
                      </div>
                    )}
                  </div>
                )
              })}
              <form className="task-quick" onSubmit={(e) => { e.preventDefault(); addPart() }}>
                <Plus size={18} />
                <input value={newPart} onChange={(e) => setNewPart(e.target.value)} placeholder={t('libPartPh')} dir="auto" enterKeyHint="done" />
                {newPart.trim() && <button type="submit" className="chip sel">{t('add')}</button>}
              </form>
            </div>
          </>
        )}

        <label className="lbl">{t('libLinkHabit')}</label>
        <div className="chips">
          <button className={`chip ${!item.habitId ? 'sel' : ''}`} onClick={() => set({ habitId: undefined })}>{t('noCategory')}</button>
          {habits.map((h: Habit) => (
            <button key={h.id} className={`chip ${item.habitId === h.id ? 'sel' : ''}`} onClick={() => set({ habitId: h.id })}>
              <i className="cat-dot" style={{ background: h.color }} />{h.name}
            </button>
          ))}
        </div>

        {tasks.length > 0 && (
          <>
            <label className="lbl">{t('libLinkTasks')}</label>
            <div className="chips">
              {tasks.map((r) => (
                <button key={r.id} className={`chip ${item.taskIds?.includes(r.id) ? 'sel' : ''}`}
                  onClick={() => set({ taskIds: item.taskIds?.includes(r.id) ? item.taskIds.filter((x) => x !== r.id) : [...(item.taskIds ?? []), r.id] })}><ListTodo size={13} />{r.title}</button>
              ))}
            </div>
          </>
        )}

        <label className="lbl">{t('libNotes')}</label>
        <textarea rows={3} dir="auto" value={item.note ?? ''} onChange={(e) => set({ note: e.target.value })} placeholder={t('libNoteOpt')} />

        {logs.length > 0 && (
          <>
            <label className="lbl">{t('libHistory')}</label>
            <div className="lib-history">
              {logs.map((l) => (
                <div key={l.id} className="lib-log">
                  <span className="lib-log-date">{shortDate(fromKey(l.date), cal)}</span>
                  <b><bdi dir="ltr">{l.amount > 0 ? '+' : ''}{num(l.amount)}</bdi> {unitLabel(item.unit)}</b>
                  {l.note && <span className="muted" dir="auto">{l.note}</span>}
                  <button className="icon-btn" onClick={() => store.deleteLog(l.id)} aria-label="delete"><X size={14} /></button>
                </div>
              ))}
            </div>
          </>
        )}
        {item.url && (
          <p className="lib-url muted small" dir="ltr">{item.url}</p>
        )}
        <div style={{ height: 40 }} />
      </div>
    </div>
  )
}

export const doingItems = (data: AppData) => data.items.filter((i) => i.status === 'doing' && (i.total || i.parts?.length))
