import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { AlarmClock, Bell, Check, ListTodo, Repeat } from 'lucide-react-native'
import type { Category, Reminder } from '../lib/types'
import { diffDays, today } from '../lib/date'
import { fmtTime, isDoneOn, repeatLabel } from '../lib/reminderItems'
import { FadeText, HabitIcon, Row, Tap, Tile, Txt, haptic } from './kit'
import { useTheme } from './theme'
import { useStore } from '../lib/store'
import { SwipeRow } from './SwipeRow'

/** One task row, laid out like a habit row: icon tile, title and details, time, then the check. */
export function TaskRow({ r, day, label, categories, linked, onToggle, onEdit }: {
  r: Reminder; day: Date; label?: string; categories: Category[]; linked?: ReactNode; onToggle: () => void; onEdit: () => void
}) {
  const { c } = useTheme()
  const store = useStore()
  const done = isDoneOn(r, day)
  const canCheck = diffDays(day, today()) <= 0
  const cat = categories.find((x) => x.id === r.categoryId)
  const color = cat?.color ?? c.accent
  return (
    <SwipeRow key={r.id} name={r.title} onEdit={onEdit} onDelete={() => store.deleteReminder(r.id)}>
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, marginBottom: 8, overflow: 'hidden' }}>
      <Tap needsOffscreenAlphaCompositing onPress={onEdit} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10, opacity: done ? 0.55 : 1 }}>
        <Tile color={color} size={40} icon={r.icon ? <HabitIcon icon={r.icon} size={19} color={color} /> : <ListTodo size={18} color={color} />} />
        <View style={{ flex: 1 }}>
          <FadeText bg={c.card} w={600} style={done ? { textDecorationLine: 'line-through' } : undefined}>{r.title}</FadeText>
          {!!r.note && <FadeText bg={c.card} size={12.5} color={c.muted}>{r.note}</FadeText>}
          {(cat || r.repeat !== 'none' || label) && (
            <Row gap={5} style={{ marginTop: 2 }}>
              {cat && <><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: cat.color }} /><Txt size={12} color={c.muted}>{cat.name}</Txt></>}
              {r.repeat !== 'none' && <><Repeat size={11} color={c.muted} /><Txt size={12} color={c.muted}>{repeatLabel(r)}</Txt></>}
              {!!label && <Txt size={12} color={c.warm}>{label}</Txt>}
            </Row>
          )}
          {linked}
        </View>
        {!!r.time && <Row gap={3}><Bell size={11} color={c.muted} /><Txt size={12} color={c.muted}>{fmtTime(r.time)}</Txt></Row>}
      </Tap>
      <View style={{ paddingHorizontal: 10 }}>
        {canCheck ? (
          <Pressable onPress={() => { haptic(done ? 'tap' : 'done'); onToggle() }} hitSlop={8}
            style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? c.accent : c.surface, borderWidth: done ? 0 : 1.5, borderColor: c.line2 }}>
            {done && <Check size={16} strokeWidth={3} color={c.onAccent} />}
          </Pressable>
        ) : <View style={{ width: 34, alignItems: 'center' }}><AlarmClock size={15} color={c.faint} /></View>}
      </View>
    </View>
    </SwipeRow>
  )
}
