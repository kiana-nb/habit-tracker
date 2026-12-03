import { createContext, useContext, useRef, type ReactNode, type RefObject } from 'react'
import { View } from 'react-native'
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import { isRtl } from '../lib/i18n'
import { haptic } from './kit'

const Outer = createContext<RefObject<GestureType | undefined> | null>(null)

/**
 * A sideways swipe that steps to the next (+1) or previous (-1) page, mirrored in Persian.
 * An `inner` swipe wins over the swipe surrounding it.
 */
export function Swipe({ onStep, inner, children }: { onStep: (step: 1 | -1) => void; inner?: boolean; children: ReactNode }) {
  const outer = useContext(Outer)
  const ref = useRef<GestureType | undefined>(undefined)
  const forward = isRtl() ? 1 : -1
  const go = (dx: number) => { haptic('select'); onStep(Math.sign(dx) === forward ? 1 : -1) }
  const pan = Gesture.Pan().withRef(ref).activeOffsetX([-20, 20]).failOffsetY([-14, 14])
    .onEnd((e) => { if (Math.abs(e.translationX) > 50) scheduleOnRN(go, e.translationX) })
  if (inner && outer) pan.blocksExternalGesture(outer)
  return (
    <Outer.Provider value={ref}>
      <GestureDetector gesture={pan}>
        <View collapsable={false}>{children}</View>
      </GestureDetector>
    </Outer.Provider>
  )
}
