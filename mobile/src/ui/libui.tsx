import { View } from 'react-native'
import { CalendarDays } from 'lucide-react-native'
import { diffDays, fromKey, shortDate, today } from '../lib/date'
import { useStore } from '../lib/store'
import type { AppData, Category, ItemKind, ItemStatus, ItemUnit, LibItem, ProgressLog } from '../lib/types'
import { UNITS, progressOf, type Progress } from '../lib/library'
import { num, t, type TKey } from '../lib/i18n'
import { HabitIcon, Row, Tile, Txt } from './kit'
import { useTheme } from './theme'

export type Track = 'amount' | 'steps' | 'none'

export const KIND_COLOR: Record<ItemKind, string> = {
  book: '#c9a85c', course: '#7f9cc2', series: '#a092c4', movie: '#d4919c', video: '#d39b76', trip: '#6fa3a0', link: '#9a958c', custom: '#8fae84',
}
/** Pixel icon each kind starts with, until the user picks another. */
export const KIND_SPRITE: Record<ItemKind, string> = {
  book: 's:book', course: 's:study', series: 's:ticket', movie: 's:ticket', video: 's:camera', trip: 's:suitcase', link: 's:document', custom: 's:plant',
}
export const KIND_TRACK: Record<ItemKind, Track> = {
  book: 'amount', course: 'amount', video: 'amount', series: 'steps', movie: 'none', trip: 'none', link: 'none', custom: 'none',
}

export const kindLabel = (k: ItemKind) => t(('k' + k[0].toUpperCase() + k.slice(1)) as TKey)
/** Built-in units are translated; a custom unit is shown as typed. */
export const unitLabel = (u?: ItemUnit) => (!u ? '' : UNITS.includes(u) ? t(('u' + u[0].toUpperCase() + u.slice(1)) as TKey) : u)
export const statusLabel = (s: ItemStatus) => t(s === 'someday' ? 'sSomeday' : s === 'doing' ? 'sDoing' : 'sDone')
export const trackOf = (it: Pick<LibItem, 'parts' | 'total'>): Track => (it.parts?.length ? 'steps' : it.total ? 'amount' : 'none')
export const pctText = (p: number) => num(Math.round(p * 100)) + '%'

export function amountText(item: LibItem, p: Progress) {
  if (p.total === undefined) return p.done ? `${num(p.done)} ${unitLabel(item.unit)}`.trim() : ''
  return `${num(p.done)} / ${num(p.total)} ${item.parts?.length ? t('libStepsU') : unitLabel(item.unit)}`.trim()
}

/** Icon and colour of an item: its own pick, else its category's colour, else the kind's default. */
export function look(item: Pick<LibItem, 'kind' | 'icon' | 'categoryId'>, cats: Category[] = []) {
  const cat = cats.find((c) => c.id === item.categoryId)
  return { icon: item.icon ?? KIND_SPRITE[item.kind], color: cat?.color ?? KIND_COLOR[item.kind] }
}

export function ItemTile({ item, cats, size = 44 }: { item: Pick<LibItem, 'kind' | 'icon' | 'categoryId'>; cats: Category[]; size?: number }) {
  const l = look(item, cats)
  return <Tile color={l.color} size={size} icon={<HabitIcon icon={l.icon} size={size * 0.48} color={l.color} />} />
}

export const progressLabel = (item: LibItem, logs: ProgressLog[]) => {
  const p = progressOf(item, logs)
  return p.pct === null ? amountText(item, p) || kindLabel(item.kind) : `${pctText(p.pct)} · ${amountText(item, p)}`
}

export const doingItems = (data: AppData) => data.items.filter((i) => i.status === 'doing' && trackOf(i) !== 'none')

export function Bar({ pct, color, thick }: { pct: number; color: string; thick?: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ height: thick ? 8 : 5, borderRadius: 4, backgroundColor: c.track, overflow: 'hidden', marginTop: 6 }}>
      <View style={{ width: `${Math.round(pct * 100)}%`, height: '100%', backgroundColor: color, borderRadius: 4 }} />
    </View>
  )
}

/** One quiet line on a habit or task naming its linked library items. */
export function LinkedItems({ items, logs, cats }: { items: LibItem[]; logs: ProgressLog[]; cats: Category[] }) {
  const { c } = useTheme()
  if (!items.length) return null
  const first = items[0]
  const pct = progressOf(first, logs).pct
  return (
    <Row gap={5} style={{ marginTop: 3 }}>
      {items.slice(0, 3).map((it) => {
        const l = look(it, cats)
        return <View key={it.id} style={{ width: 18, height: 18, borderRadius: 5, backgroundColor: l.color + '33', alignItems: 'center', justifyContent: 'center' }}><HabitIcon icon={l.icon} size={11} color={l.color} /></View>
      })}
      {items.length === 1 && <Txt size={12} color={c.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{first.title}{pct !== null ? ` · ${pctText(pct)}` : ''}</Txt>}
      {items.length > 3 && <Txt size={12} color={c.muted}>+{num(items.length - 3)}</Txt>}
    </Row>
  )
}

/** "in 3 days", "today", "2 days late". */
export function dueText(k: string) {
  const n = diffDays(fromKey(k), today())
  return n === 0 ? t('libDueToday') : n > 0 ? t('libDueIn', { n: num(n) }) : t('libDueLate', { n: num(-n) })
}

export function DueTag({ date }: { date: string }) {
  const { c } = useTheme()
  const store = useStore()
  const n = diffDays(fromKey(date), today())
  const color = n < 0 ? c.danger : n <= 7 ? c.warm : c.muted
  return (
    <Row gap={4}>
      <CalendarDays size={11} color={color} />
      <Txt size={12} color={color}>{n > 30 || n < -30 ? shortDate(fromKey(date), store.data.settings.calendar) : dueText(date)}</Txt>
    </Row>
  )
}

