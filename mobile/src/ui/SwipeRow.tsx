import type { ReactNode } from 'react'
import { Alert } from 'react-native'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'
import { Pencil, Trash2 } from 'lucide-react-native'
import { isRtl, t } from '../lib/i18n'
import { Tap, haptic } from './kit'
import { useTheme } from './theme'

/** The round buttons behind a row. They fade in with the swipe, so nothing shows around a closed card. */
function Actions({ drag, children }: { drag: SharedValue<number>; children: ReactNode }) {
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.abs(drag.value) / 60) }))
  return <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, paddingHorizontal: 10 }, fade]}>{children}</Animated.View>
}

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
  const action = (Icon: typeof Pencil, label: string, bg: string, fg: string, onPress: () => void) => (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
      <Icon size={19} color={fg} />
    </Tap>
  )
  const actions = (_p: unknown, drag: SharedValue<number>, row: SwipeableMethods) => (
    <Actions drag={drag}>
      {action(Pencil, t('edit'), c.surface2, c.ink, () => { row.close(); onEdit() })}
      {action(Trash2, t('swipeDelete'), c.dangerSoft, c.danger, () => { row.close(); confirm() })}
    </Actions>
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
