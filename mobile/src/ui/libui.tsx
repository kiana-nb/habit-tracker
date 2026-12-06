import { View } from 'react-native'
import { CalendarDays } from 'lucide-react-native'
import { diffDays, fromKey, shortDate, today } from '../lib/date'
import { useStore } from '../lib/store'
import type { AppData, Category, ItemKind, ItemStatus, ItemUnit, LibItem, ProgressLog } from '../lib/types'
import { KINDS, progressOf, savedType, unitLabel, type Progress, type Track } from '../lib/library'
import { num, t, type TKey } from '../lib/i18n'
import { HabitIcon, Row, Tile, Txt } from './kit'
import { currentAccent, useTheme } from './theme'

export type { Track }

export const KIND_COLOR: Record<ItemKind, string> = {
  book: '#c9a85c', course: '#7f9cc2', series: '#a092c4', movie: '#d4919c', video: '#d39b76', trip: '#6fa3a0', link: '#9a958c', custom: '#8fae84',
}
/** Pixel icon each built-in type starts with. */
const KIND_SPRITE: Record<string, string> = {
  book: 's:book', course: 's:study', series: 's:ticket', movie: 's:ticket', video: 's:camera', trip: 's:suitcase', link: 's:document', custom: 's:plant',
}
export const spriteOf = (k: ItemKind) => savedType(k)?.icon ?? KIND_SPRITE[k] ?? 's:plant'
export const colorOf = (k: ItemKind) => savedType(k)?.color ?? KIND_COLOR[k] ?? currentAccent
export const kindLabel = (k: ItemKind) => savedType(k)?.name || t(KINDS.includes(k) ? (('k' + k[0].toUpperCase() + k.slice(1)) as TKey) : 'kCustom')
export { unitLabel }
export const statusLabel = (s: ItemStatus) => t(s === 'someday' ? 'sSomeday' : s === 'doing' ? 'sDoing' : 'sDone')
/** A unit alone is enough to count an amount; the total is optional. */
export const trackOf = (it: Pick<LibItem, 'parts' | 'total' | 'unit'>): Track => (it.parts ? 'steps' : it.total || it.unit ? 'amount' : 'none')
export const pctText = (p: number) => num(Math.round(p * 100)) + '%'

export function amountText(item: LibItem, p: Progress) {
  // Anything counted in a unit shows it, even before the first log.
  if (p.total === undefined) return p.done || item.unit ? `${num(p.done)} ${unitLabel(item.unit)}`.trim() : ''
  return `${num(p.done)} / ${num(p.total)} ${unitLabel(item.unit) || (item.parts ? t('libStepsU') : '')}`.trim()
}

/** Icon and colour of an item: its own pick, else its category's colour, else the kind's default. */
export function look(item: Pick<LibItem, 'kind' | 'icon' | 'photo' | 'color' | 'categoryId'>, cats: Category[] = []) {
  const cat = cats.find((c) => c.id === item.categoryId)
  // `photo` is how earlier builds stored an item's picture.
  return { icon: item.photo ? 'p:' + item.photo : item.icon ?? spriteOf(item.kind), color: item.color ?? cat?.color ?? colorOf(item.kind) }
}

export function ItemTile({ item, cats, size = 44 }: { item: Pick<LibItem, 'kind' | 'icon' | 'photo' | 'color' | 'categoryId'>; cats: Category[]; size?: number }) {
  const l = look(item, cats)
  return <Tile color={l.color} size={size} icon={<HabitIcon icon={l.icon} size={size * 0.48} color={l.color} />} />
}

/** The line under an item in every list: its type, then the progress with its unit. */
export const progressLabel = (item: LibItem, logs: ProgressLog[]) => {
  const p = progressOf(item, logs)
  return [kindLabel(item.kind), p.pct === null ? '' : pctText(p.pct), amountText(item, p)].filter(Boolean).join(' · ')
}

/** The small label naming an item's type on picture tiles. */
export function TypeTag({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ maxWidth: '100%', borderRadius: 99, paddingHorizontal: 7, paddingVertical: 1, backgroundColor: color + '26' }}>
      <Txt size={10} numberOfLines={1}>{label}</Txt>
    </View>
  )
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

