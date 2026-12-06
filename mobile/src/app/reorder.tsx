import { useState } from 'react'
import { View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist'
import { GripVertical } from 'lucide-react-native'
import type { ItemStatus } from '../lib/types'
import { isParked } from '../lib/date'
import { t } from '../lib/i18n'
import { sortHabits, useStore } from '../lib/store'
import { typeIds } from '../lib/library'
import { Badge, HabitIcon, Tap, Txt, haptic } from '../ui/kit'
import { ItemTile, kindLabel, progressLabel, spriteOf, colorOf } from '../ui/libui'
import { Page } from '../ui/Page'
import { useTheme } from '../ui/theme'

type Entry = { id: string; name: string; sub?: string; icon: React.ReactNode }

/** Drag rows by holding them. `of` is "habits", "types", "categories" or the status of the list items being ordered. */
export default function Reorder() {
  const { of } = useLocalSearchParams<{ of: 'habits' | 'types' | 'categories' | ItemStatus }>()
  const store = useStore()
  const { c } = useTheme()
  const { data } = store
  const fresh: Entry[] = of === 'types'
    ? typeIds().map((k) => ({ id: k, name: kindLabel(k), icon: <HabitIcon icon={spriteOf(k)} size={24} color={colorOf(k)} /> }))
    : of === 'categories'
    ? data.categories.map((x) => ({ id: x.id, name: x.name, icon: <View style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: x.color }} /></View> }))
    : of === 'habits'
    ? sortHabits(data.habits).filter((h) => !isParked(h)).map((h) => ({ id: h.id, name: h.name, icon: <Badge habit={h} size={36} /> }))
    : data.items.filter((i) => i.status === of).map((i) => ({ id: i.id, name: i.title, sub: progressLabel(i, data.progress), icon: <ItemTile item={i} cats={data.categories} size={36} /> }))
  // Keep the dropped order locally until the store catches up, so the list never snaps back and forth.
  const [order, setOrder] = useState<string[] | null>(null)
  const entries = order ? [...fresh].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) : fresh
  const save = (ids: string[]) => {
    if (of === 'types') return store.setSettings({ typeOrder: ids })
    if (of === 'categories') return store.reorderCategories(ids)
    if (of !== 'habits') return store.reorderItems(ids)
    // Parked habits keep a place after the visible ones.
    store.reorder([...ids, ...data.habits.map((h) => h.id).filter((id) => !ids.includes(id))])
  }
  const render = ({ item, drag, isActive }: RenderItemParams<Entry>) => (
    <Tap onLongPress={drag} delayLongPress={150}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, marginBottom: 8, borderRadius: 14, backgroundColor: isActive ? c.accentSoft : c.card }}>
      {item.icon}
      <View style={{ flex: 1 }}>
        <Txt numberOfLines={1}>{item.name}</Txt>
        {!!item.sub && <Txt size={12} color={c.muted} numberOfLines={1}>{item.sub}</Txt>}
      </View>
      <GripVertical size={18} color={c.faint} />
    </Tap>
  )
  return (
    <Page title={t('reorderTitle')} scroll={false}>
      <View style={{ flex: 1, paddingTop: 8 }}>
        <DraggableFlatList data={entries} keyExtractor={(x) => x.id} renderItem={render} containerStyle={{ flex: 1 }}
          activationDistance={12} onDragBegin={() => haptic('select')}
          onDragEnd={({ data: next }) => { const ids = next.map((x) => x.id); setOrder(ids); save(ids); haptic('tap') }} />
      </View>
    </Page>
  )
}
