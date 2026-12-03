import type { ReactNode } from 'react'
import { Alert, View } from 'react-native'
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'
import { Pencil, Trash2 } from 'lucide-react-native'
import { isRtl, t } from '../lib/i18n'
import { Tap, Txt, haptic } from './kit'
import { useTheme } from './theme'

/**
 * A list card that slides aside to show edit and delete, like iOS lists. Delete always asks first.
 * The card inside is expected to have an 8px bottom margin and 16px corners.
 */
export function SwipeRow({ name, onEdit, onDelete, children }: { name: string; onEdit: () => void; onDelete: () => void; children: ReactNode }) {
  const { c } = useTheme()
  const confirm = () => Alert.alert(name, t('swipeWarn'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('swipeDelete'), style: 'destructive', onPress: onDelete },
  ], { cancelable: true })
  const action = (Icon: typeof Pencil, label: string, bg: string, onPress: () => void) => (
    <Tap onPress={onPress} style={{ width: 68, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: bg, borderRadius: 16 }}>
      <Icon size={18} color="#fff" />
      <Txt size={11.5} w={600} color="#fff">{label}</Txt>
    </Tap>
  )
  const actions = (_p: unknown, _x: unknown, row: SwipeableMethods) => (
    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8, paddingHorizontal: 6 }}>
      {action(Pencil, t('edit'), '#7f9cc2', () => { row.close(); onEdit() })}
      {action(Trash2, t('swipeDelete'), c.danger, () => { row.close(); confirm() })}
    </View>
  )
  // Persian mirrors the gesture: swipe towards the end of the line.
  const side = isRtl() ? { renderLeftActions: actions } : { renderRightActions: actions }
  return (
    <ReanimatedSwipeable {...side} friction={1.6} overshootLeft={false} overshootRight={false} dragOffsetFromLeft={20} dragOffsetFromRight={-20}
      onSwipeableWillOpen={() => haptic('select')}>
      {children}
    </ReanimatedSwipeable>
  )
}
