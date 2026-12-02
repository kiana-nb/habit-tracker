import { haptic } from './lib/native'
import { Annoyed, Frown, Laugh, Meh, Smile, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Ban, Check, ChevronDown, Moon, Plus, X } from './lib/ui-icons'
import type { Category, Habit, Mood } from './types'
import { isDue, restReason } from './lib/date'
import { num, t } from './lib/i18n'
import { HABIT_EMOJIS, HABIT_ICONS, HABIT_SPRITE_GROUPS, HabitIcon, iconId, spriteId } from './lib/icons'

/** A collapsed row that opens a group of less-used fields in a sheet. */
export function Disclosure({ label, lead, hint, open, onToggle, children }: {
  label: string; lead?: ReactNode; hint?: string; open: boolean; onToggle: () => void; children: ReactNode
}) {
  return (
    <>
      <button type="button" className="lib-more disclosure" onClick={onToggle} aria-expanded={open}>
        <span>{lead}{label}{hint && !open && <small className="disclosure-hint">{hint}</small>}</span>
        <ChevronDown size={15} className={open ? 'flip' : ''} />
      </button>
      {open && <div className="disclosure-body">{children}</div>}
    </>
  )
}

type IconTab = 'pixel' | 'icons' | 'emojis'
const tabOf = (icon?: string): IconTab => (!icon || icon.startsWith('s:') ? 'pixel' : icon.startsWith('i:') ? 'icons' : 'emojis')

/** Icon chooser shared by habits and tasks: pixel sprites, line icons or emoji. Tasks may also have no icon. */
export function IconPicker({ value, onChange, color, allowNone }: {
  value?: string
  onChange: (icon: string | undefined) => void
  color?: string
  allowNone?: boolean
}) {
  const [tab, setTab] = useState<IconTab>(tabOf(value))
  const choices = tab === 'icons' ? Object.keys(HABIT_ICONS).map(iconId) : HABIT_EMOJIS
  // Tasks see everyday errands first.
  const groups = allowNone ? [...HABIT_SPRITE_GROUPS].sort((a, b) => Number(b.key === 'Errands') - Number(a.key === 'Errands')) : HABIT_SPRITE_GROUPS
  const selStyle = (on: boolean): CSSProperties | undefined =>
    on && color ? { background: color + '40', borderColor: color, color } : undefined
  return (
    <>
      <div className="lbl-row">
        <label className="lbl">{t('icon')}</label>
        <div className="seg mini">
          <button className={tab === 'pixel' ? 'on' : ''} onClick={() => setTab('pixel')}>{t('pixelArt')}</button>
          <button className={tab === 'icons' ? 'on' : ''} onClick={() => setTab('icons')}>{t('icons')}</button>
          <button className={tab === 'emojis' ? 'on' : ''} onClick={() => setTab('emojis')}>{t('emojis')}</button>
        </div>
      </div>
      {allowNone && tab !== 'pixel' && (
        <div className="icons">
          <button className={!value ? 'sel' : ''} onClick={() => onChange(undefined)} aria-label={t('noIcon')} title={t('noIcon')}>
            <Ban size={18} />
          </button>
        </div>
      )}
      {tab === 'pixel'
        ? <SpritePager groups={groups} value={value} onChange={onChange} selStyle={selStyle} allowNone={allowNone} />
        : (
          <div className="icons">
            {choices.map((i) => (
              <button key={i} className={value === i ? 'sel' : ''} style={selStyle(value === i)} onClick={() => onChange(i)}>
                <HabitIcon icon={i} size={20} />
              </button>
            ))}
          </div>
        )}
    </>
  )
}

const PER_ROW = 6
const PER_PAGE = PER_ROW * 2

/** Pixel sprites in pages of two rows: swipe sideways, or tap a group name to jump to it. */
function SpritePager({ groups, value, onChange, selStyle, allowNone }: {
  groups: { key: string; names: string[] }[]
  value?: string
  onChange: (icon: string | undefined) => void
  selStyle: (on: boolean) => CSSProperties | undefined
  allowNone?: boolean
}) {
  const pager = useRef<HTMLDivElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  // Each page holds two rows of PER_ROW icons; a group longer than that spans more than one page.
  const pages = groups.flatMap((g, gi) => {
    const out: { key: string; group: number; names: string[] }[] = []
    for (let k = 0; k < g.names.length; k += PER_PAGE) out.push({ key: g.key + k, group: gi, names: g.names.slice(k, k + PER_PAGE) })
    return out
  })
  const firstPage = (gi: number) => pages.findIndex((pg) => pg.group === gi)
  const start = Math.max(0, pages.findIndex((pg) => value && pg.names.includes(value.slice(2))))
  const [page, setPage] = useState(start)
  const group = pages[page]?.group ?? 0
  const groupPages = pages.map((pg, i) => ({ ...pg, i })).filter((pg) => pg.group === group)

  const go = (i: number, smooth = true) => {
    const el = pager.current?.children[i] as HTMLElement | undefined
    el?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', inline: 'start', block: 'nearest' })
  }
  // Open on the page that holds the current icon.
  useEffect(() => { go(start, false) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Keep the active group name in view.
  useEffect(() => {
    const chip = chips.current?.querySelector<HTMLElement>(`[data-g="${group}"]`)
    chip?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [group])

  // scrollLeft is negative in RTL, so use its size.
  const onScroll = () => {
    const el = pager.current
    if (!el) return
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth)
    if (i !== page) setPage(i)
  }

  return (
    <div className="sprite-pager">
      <div className="pager-chips" ref={chips}>
        {allowNone && (
          <button className={`none ${!value ? 'on' : ''}`} onClick={() => onChange(undefined)}><Ban size={13} />{t('noIcon')}</button>
        )}
        {groups.map((g, gi) => (
          <button key={g.key} data-g={gi} className={group === gi ? 'on' : ''} onClick={() => go(firstPage(gi))}>
            {t(('grp' + g.key) as Parameters<typeof t>[0])}
          </button>
        ))}
      </div>
      <div className="pager" ref={pager} onScroll={onScroll}>
        {pages.map((pg) => (
          <div className="icons pager-page" key={pg.key}>
            {pg.names.map(spriteId).map((i) => (
              <button key={i} className={value === i ? 'sel' : ''} style={selStyle(value === i)} onClick={() => onChange(i)}>
                <HabitIcon icon={i} size={20} />
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="pager-dots" aria-hidden>
        {groupPages.map((pg) => <i key={pg.key} className={page === pg.i ? 'on' : ''} />)}
      </div>
    </div>
  )
}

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
  const tap = () => {
    // A short tick on each check-in, a double tick when the day is complete (Android).
    haptic(count + 1 === target ? 'done' : 'tap')
    onTap()
  }
  return (
    <button className={cls} style={style} onClick={tap} aria-label={`${habit.name} · ${num(count)}/${num(target)}${isToday ? ' · ' + t('today') : ''}`}>
      {content}
    </button>
  )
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

/** Mood scale as line icons (no emoji), worst to best. */
export const MOODS: { v: Mood; I: LucideIcon }[] = [
  { v: 1, I: Frown }, { v: 2, I: Annoyed }, { v: 3, I: Meh }, { v: 4, I: Smile }, { v: 5, I: Laugh },
]
export function moodEmoji(m?: Mood, size = 15) {
  const x = MOODS.find((y) => y.v === m)
  return x ? <x.I size={size} className={`mood-ico m${x.v}`} /> : null
}
