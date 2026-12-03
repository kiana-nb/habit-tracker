import { useMemo, useState } from 'react'
import { View } from 'react-native'
import type { CalendarMode, Habit } from '../lib/types'
import { addDays, diffDays, isDue, monthLabel, satIndex, toKey, today, weekHeaders } from '../lib/date'
import { t } from '../lib/i18n'
import { Row, Txt } from './kit'
import { useTheme } from './theme'

export type CheckIns = Record<string, Record<string, number>>

export function tally(habits: Habit[], checkIns: CheckIns, days: Date[]) {
  const tday = today()
  let due = 0, done = 0
  const per = new Map<string, { due: number; done: number }>()
  for (const d of days) {
    if (diffDays(d, tday) > 0) continue
    const k = toKey(d)
    for (const h of habits) {
      if (!isDue(h, d)) continue
      const ok = (checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay
      due++
      if (ok) done++
      const e = per.get(h.id) ?? { due: 0, done: 0 }
      e.due++
      if (ok) e.done++
      per.set(h.id, e)
    }
  }
  return { due, done, per }
}
export const ratio = (x: { due: number; done: number }) => (x.due ? x.done / x.due : null)
const CELL_GAP = 2
const DAY_LABEL = 14

/**
 * A year of days like GitHub's contribution graph: weeks are columns, a darker cell means more habits done.
 * The year is split into two rows of half a year, so it fits the screen without scrolling.
 */
export function Heatmap({ habits, checkIns, cal, days }: { habits: Habit[]; checkIns: CheckIns; cal: CalendarMode; days: Date[] }) {
  const { c } = useTheme()
  const [width, setWidth] = useState(0)
  const weeks = useMemo(() => {
    const cells: (Date | null)[] = [...Array.from({ length: satIndex(days[0]) }, () => null), ...days]
    return Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => Array.from({ length: 7 }, (_, d) => cells[w * 7 + d] ?? null))
  }, [days])
  const half = Math.ceil(weeks.length / 2)
  const side = width ? (width - DAY_LABEL - CELL_GAP * half) / half : 0
  const levels = [c.track, c.accent + '40', c.accent + '73', c.accent + 'B3', c.accent]
  const colorOf = (d: Date) => {
    if (diffDays(d, today()) > 0) return c.track + '80'
    const r = ratio(tally(habits, checkIns, [d]))
    return levels[!r ? 0 : r <= 0.25 ? 1 : r <= 0.5 ? 2 : r < 1 ? 3 : 4]
  }
  // A month is named only above the week holding its first day, so a partial month at either end
  // is never repeated and two names can't touch.
  const month = (d: Date) => monthLabel(d, cal).split(' ')[0]
  const names = weeks.map((w) => { const first = w.find((d) => d && month(d) !== month(addDays(d, -1))); return first ? month(first) : '' })
  const square = (color: string, size: number, key?: string | number) => <View key={key} style={{ width: size, height: size, borderRadius: 2.5, backgroundColor: color }} />
  return (
    <View style={{ marginTop: 12 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {side > 0 && [0, half].map((from) => (
        <View key={from} style={{ flexDirection: 'row', gap: CELL_GAP, marginBottom: 8 }}>
          <View style={{ width: DAY_LABEL, gap: CELL_GAP, paddingTop: 14 }}>
            {weekHeaders().map((h, i) => <Txt key={i} size={8} color={c.muted} style={{ height: side, lineHeight: side }}>{i % 2 === 0 ? h : ''}</Txt>)}
          </View>
          {weeks.slice(from, from + half).map((w, i) => (
            <View key={i} style={{ width: side, gap: CELL_GAP }}>
              <View style={{ height: 14 - CELL_GAP }}>
                {!!names[from + i] && i <= half - 3 && (
                  <Txt size={9} color={c.muted} numberOfLines={1} style={{ position: 'absolute', width: 44, start: 0 }}>{names[from + i]}</Txt>
                )}
              </View>
              {w.map((d, j) => square(d ? colorOf(d) : 'transparent', side, j))}
            </View>
          ))}
        </View>
      ))}
      <Row gap={4} style={{ justifyContent: 'flex-end' }}>
        <Txt size={10} color={c.muted}>{t('prgLess')}</Txt>
        {levels.map((l) => square(l, 10, l))}
        <Txt size={10} color={c.muted}>{t('prgMore')}</Txt>
      </Row>
    </View>
  )
}

