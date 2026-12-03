import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { View } from 'react-native'
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler'
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { isRtl } from '../lib/i18n'
import { haptic } from './kit'

const Outer = createContext<RefObject<GestureType | undefined> | null>(null)
const GAP = 16
const GLIDE = { duration: 260, easing: Easing.out(Easing.cubic) }

/** One page of the strip; it sits `i - pos` page widths away from the visible spot. */
function Slide({ i, pos, width, dir, current, children }: { i: number; pos: SharedValue<number>; width: SharedValue<number>; dir: number; current: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (i - pos.value) * (width.value + GAP) * dir }] }))
  // The current page gives the pager its height; the others float beside it.
  return <Animated.View collapsable={false} style={[current ? null : { position: 'absolute', top: 0, start: 0, end: 0 }, style]}>{children}</Animated.View>
}

/**
 * Sideways paging that follows the finger, with the neighbouring page sliding in beside the current one
 * (mirrored in Persian). Pages are whole numbers from `min` to `max`. An `inner` pager wins over the one
 * surrounding it. Every sideways swipe between pages in the app goes through this.
 */
export function Swipe({ page, min = -100000, max = 100000, onPage, render, inner }: {
  page: number; min?: number; max?: number; onPage: (page: number) => void; render: (page: number) => ReactNode; inner?: boolean
}) {
  const outer = useContext(Outer)
  const ref = useRef<GestureType | undefined>(undefined)
  const dir = isRtl() ? -1 : 1
  const pos = useSharedValue(page)
  const from = useSharedValue(page)
  const width = useSharedValue(360)
  const [moving, setMoving] = useState(false)
  // The page last at rest: it stays mounted while a tapped tab slides over it.
  const [rest, setRest] = useState(page)

  const settle = (to: number) => {
    setRest(to)
    setMoving(false)
    if (to !== page) { haptic('select'); onPage(to) }
  }
  // A tab or arrow changed the page: slide there if it is next door, otherwise jump.
  useEffect(() => {
    if (Math.abs(pos.value - page) < 0.001) { setRest(page); return }
    if (Math.abs(pos.value - page) > 1.001) { pos.value = page; setRest(page); return }
    pos.value = withTiming(page, GLIDE, (done) => { if (done) scheduleOnRN(setRest, page) })
  }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  const pan = Gesture.Pan().withRef(ref).activeOffsetX([-12, 12]).failOffsetY([-14, 14])
    .onStart(() => {
      cancelAnimation(pos)
      from.value = page
      scheduleOnRN(setMoving, true)
    })
    .onUpdate((e) => {
      let d = Math.max(-1, Math.min(1, (-e.translationX * dir) / width.value))
      // Past the first or last page it only gives a little, like a rubber band.
      if (from.value + d < min || from.value + d > max) d *= 0.2
      pos.value = from.value + d
    })
    .onEnd((e) => {
      const d = pos.value - from.value
      const v = -e.velocityX * dir
      const go = Math.abs(d) > 0.33 || (Math.abs(v) > 450 && Math.sign(v) === Math.sign(d))
      const to = Math.max(min, Math.min(max, from.value + (go ? Math.sign(d) : 0)))
      pos.value = withTiming(to, GLIDE, () => scheduleOnRN(settle, to))
    })
  if (inner && outer) pan.blocksExternalGesture(outer)

  const shown = new Set([page, rest])
  if (moving) { shown.add(page - 1); shown.add(page + 1) }
  return (
    <Outer.Provider value={ref}>
      <GestureDetector gesture={pan}>
        <View collapsable={false} onLayout={(e) => { width.value = e.nativeEvent.layout.width }}>
          {[...shown].filter((i) => i >= min && i <= max).sort((a, b) => a - b).map((i) => (
            <Slide key={i} i={i} pos={pos} width={width} dir={dir} current={i === page}>{render(i)}</Slide>
          ))}
        </View>
      </GestureDetector>
    </Outer.Provider>
  )
}
