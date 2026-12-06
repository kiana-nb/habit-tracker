import { useEffect, useRef, type ComponentRef } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { dayNum, toKey, weekdayShort } from '../lib/date'
import type { CalendarMode } from '../lib/types'
import { digits, t } from '../lib/i18n'
import { fromMin, toMin } from '../lib/slot'
import { Txt } from './kit'
import { useTheme } from './theme'

/** One thing on the grid: with a start it is a block, without one it sits in the all-day strip. */
export interface GridEvent {
  id: string
  title: string
  color: string
  /** HH:mm, or empty for an all-day entry. */
  start: string
  /** Minutes; 0 draws a short block. */
  duration: number
  done: boolean
  onPress: () => void
}

const HOUR = 56
const GUTTER = 44
/** How tall a block with no duration is drawn, in minutes. */
const MIN_BLOCK = 30

/** Places overlapping blocks side by side: each gets a lane and the number of lanes in its cluster. */
function lanes(events: GridEvent[]) {
  const sorted = [...events].sort((a, b) => toMin(a.start) - toMin(b.start))
  const out: { e: GridEvent; lane: number; of: number }[] = []
  let cluster: typeof out = []
  let clusterEnd = -1
  const flush = () => { cluster.forEach((x) => { x.of = Math.max(...cluster.map((y) => y.lane)) + 1 }); out.push(...cluster); cluster = [] }
  const ends: number[] = []
  for (const e of sorted) {
    const s = toMin(e.start)
    const end = s + Math.max(e.duration, MIN_BLOCK)
    if (s >= clusterEnd) { flush(); ends.length = 0; clusterEnd = -1 }
    let lane = ends.findIndex((x) => x <= s)
    if (lane < 0) lane = ends.length
    ends[lane] = end
    clusterEnd = Math.max(clusterEnd, end)
    cluster.push({ e, lane, of: 1 })
  }
  flush()
  return out
}

/** Google-Calendar-style day columns with an hour axis, an all-day strip and timed blocks. */
export function TimeGrid({ days, cal, selected, today, events, onPickDay, onAddAt, height = 460 }: {
  days: Date[]; cal: CalendarMode; selected: string; today: string
  events: (d: Date) => GridEvent[]
  onPickDay: (key: string) => void
  /** Long press on an empty spot: the day and the time (HH:mm) pressed. */
  onAddAt: (key: string, time: string) => void
  height?: number
}) {
  const { c } = useTheme()
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null)
  // Opens near the working day, or the current hour when today is shown.
  useEffect(() => {
    const now = new Date()
    const at = days.some((d) => toKey(d) === today) ? Math.max(0, now.getHours() - 1) : 7
    scroller.current?.scrollTo({ y: at * HOUR, animated: false })
  }, [days[0] && toKey(days[0]), days.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const perDay = days.map((d) => events(d))
  const allDay = perDay.map((list) => list.filter((e) => !e.start))
  const stripRows = Math.max(0, ...allDay.map((l) => l.length))
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()

  return (
    <View>
      <View style={{ flexDirection: 'row', paddingStart: GUTTER, paddingBottom: 6 }}>
        {days.map((d) => {
          const k = toKey(d)
          const isT = k === today
          return (
            <Pressable key={k} onPress={() => onPickDay(k)} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <Txt size={11} color={isT ? c.accentInk : c.muted} w={isT ? 700 : 500}>{weekdayShort(d)}</Txt>
              <View style={{ minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: isT ? c.accent : k === selected ? c.accentSoft : 'transparent' }}>
                <Txt w={700} size={14} color={isT ? c.onAccent : c.ink} style={{ textAlign: 'center' }}>{dayNum(d, cal)}</Txt>
              </View>
            </Pressable>
          )
        })}
      </View>

      {stripRows > 0 && (
        <View style={{ flexDirection: 'row', paddingStart: GUTTER, paddingBottom: 6, borderBottomWidth: 0.5, borderColor: c.line }}>
          <View style={{ position: 'absolute', start: 0, width: GUTTER, paddingEnd: 6 }}>
            <Txt size={9.5} color={c.faint} numberOfLines={2} style={{ textAlign: 'center' }}>{t('allDay')}</Txt>
          </View>
          {allDay.map((list, i) => (
            <View key={i} style={{ flex: 1, gap: 2, paddingHorizontal: 1 }}>
              {list.map((e) => (
                <Pressable key={e.id} onPress={e.onPress} style={{ borderRadius: 5, paddingHorizontal: 4, paddingVertical: 2, backgroundColor: e.color + '33', opacity: e.done ? 0.5 : 1 }}>
                  <Txt size={10.5} numberOfLines={1} ellipsizeMode="clip" color={c.ink} style={e.done ? { textDecorationLine: 'line-through' } : undefined}>{e.title}</Txt>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      )}

      <ScrollView ref={scroller} nestedScrollEnabled style={{ height }} showsVerticalScrollIndicator={false}>
        <View style={{ height: HOUR * 24, flexDirection: 'row' }}>
          <View style={{ width: GUTTER }}>
            {Array.from({ length: 24 }, (_, h) => (
              <Txt key={h} size={10} color={c.faint} style={{ position: 'absolute', top: h * HOUR - 6, width: GUTTER - 6, textAlign: 'right' }}>{h === 0 ? '' : digits(fromMin(h * 60))}</Txt>
            ))}
          </View>
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {Array.from({ length: 24 }, (_, h) => (
              <View key={h} pointerEvents="none" style={{ position: 'absolute', start: 0, end: 0, top: h * HOUR, height: 0.5, backgroundColor: c.line }} />
            ))}
            {days.map((d, i) => {
              const k = toKey(d)
              const timed = perDay[i].filter((e) => e.start)
              return (
                <Pressable key={k} style={{ flex: 1, borderStartWidth: 0.5, borderColor: c.line }}
                  onLongPress={(ev) => onAddAt(k, fromMin(Math.floor(ev.nativeEvent.locationY / HOUR * 4) * 15))} delayLongPress={350}>
                  {lanes(timed).map(({ e, lane, of }) => {
                    const top = (toMin(e.start) / 60) * HOUR
                    const h = (Math.max(e.duration, MIN_BLOCK) / 60) * HOUR
                    return (
                      <Pressable key={e.id} onPress={e.onPress} style={{
                        position: 'absolute', top, height: h - 1, start: `${(lane / of) * 100}%`, width: `${100 / of}%`, paddingHorizontal: 1,
                      }}>
                        <View style={{ flex: 1, borderRadius: 6, padding: 3, backgroundColor: e.color + '40', borderStartWidth: 3, borderColor: e.color, opacity: e.done ? 0.5 : 1, overflow: 'hidden' }}>
                          <Txt size={10.5} w={600} numberOfLines={h > 60 ? 3 : 1} color={c.ink} style={e.done ? { textDecorationLine: 'line-through' } : undefined}>{e.title}</Txt>
                          {h > 44 && <Txt size={9.5} color={c.muted} numberOfLines={1}>{digits(e.start)}</Txt>}
                        </View>
                      </Pressable>
                    )
                  })}
                  {k === today && <View pointerEvents="none" style={{ position: 'absolute', start: 0, end: 0, top: (nowMin / 60) * HOUR, height: 1.5, backgroundColor: c.warm }} />}
                </Pressable>
              )
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
