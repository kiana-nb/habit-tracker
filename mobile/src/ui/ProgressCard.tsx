import { useMemo, useState } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import type { CalendarMode, Habit } from '../lib/types'
import { addDays, dayNum, monthDays, satIndex, toKey, today, weekdayName } from '../lib/date'
import { num, t } from '../lib/i18n'
import { Card, FadeText, HabitIcon, Row, Seg, Txt } from './kit'
import { Heatmap, ratio, tally, type CheckIns } from './Heatmap'
import { useTheme } from './theme'

const pctText = (r: number | null) => (r === null ? '–' : num(Math.round(r * 100)) + '%')

type Period = 'week' | 'month' | 'year'

/** Week, month and year progress: an overall rate, a bar per day (or month), and each habit's rate. */
export function ProgressCard({ habits, checkIns, cal, anchor, style }: { habits: Habit[]; checkIns: CheckIns; cal: CalendarMode; anchor: Date; style?: StyleProp<ViewStyle> }) {
  const month = useMemo(() => monthDays(anchor, cal), [anchor, cal])
  const { c } = useTheme()
  const [period, setPeriod] = useState<Period>('week')
  const tKey = toKey(today())
  const cols = useMemo(() => {
    if (period === 'week') {
      const start = addDays(anchor, -satIndex(anchor))
      return Array.from({ length: 7 }, (_, i) => { const d = addDays(start, i); return { key: toKey(d), label: weekdayName(d.getDay(), 'narrow'), days: [d], now: toKey(d) === tKey } })
    }
    if (period === 'month') return month.map((d, i) => ({ key: toKey(d), label: i === 0 || (i + 1) % 5 === 0 ? dayNum(d, cal) : '', days: [d], now: toKey(d) === tKey }))
    const months: Date[][] = []
    let m = month
    for (let i = 0; i < 12; i++) { months.unshift(m); m = monthDays(addDays(m[0], -1), cal) }
    return months.map((ds) => ({ key: toKey(ds[0]), label: '', days: ds, now: false }))
  }, [period, anchor, month, cal, tKey])
  const total = tally(habits, checkIns, cols.flatMap((x) => x.days))
  const bars = cols.map((x) => ({ ...x, r: ratio(tally(habits, checkIns, x.days)) }))
  const rows = habits.map((h) => ({ h, r: ratio(total.per.get(h.id) ?? { due: 0, done: 0 }) })).filter((x) => x.r !== null)
  return (
    <Card style={[{ padding: 14 }, style]}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt w={700} size={16}>{t('prgTitle')}</Txt>
        <View style={{ width: 190 }}>
          <Seg small value={period} onChange={setPeriod} options={[{ v: 'week', label: t('prgWeek') }, { v: 'month', label: t('prgMonth') }, { v: 'year', label: t('prgYear') }]} />
        </View>
      </Row>
      {total.due === 0 ? <Txt size={13} color={c.muted} style={{ marginTop: 12 }}>{t('prgEmpty')}</Txt> : (
        <>
          <Row gap={10} style={{ marginTop: 12 }}>
            <Txt w={700} size={28}>{pctText(ratio(total))}</Txt>
            <Txt size={13} color={c.muted}>{t('prgChecks', { a: num(total.done), b: num(total.due) })}</Txt>
          </Row>
          {period === 'year' ? <Heatmap habits={habits} checkIns={checkIns} cal={cal} days={cols.flatMap((x) => x.days)} /> : (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: period === 'month' ? 1.5 : 5, marginTop: 10 }}>
              {bars.map((b) => (
                <View key={b.key} style={{ flex: 1, alignItems: 'center', height: '100%' }}>
                  <View style={{ flex: 1, width: '100%', borderRadius: 4, backgroundColor: c.track, justifyContent: 'flex-end', overflow: 'hidden' }}>
                    <View style={{ height: b.r === null ? 0 : `${Math.max(b.r, 0.04) * 100}%`, backgroundColor: b.now ? c.accent : c.accent + '99' }} />
                  </View>
                  <Txt size={9} color={b.now ? c.accentInk : c.muted} numberOfLines={1} style={{ marginTop: 3 }}>{b.label || ' '}</Txt>
                </View>
              ))}
            </View>
          )}
          <View style={{ marginTop: 12, gap: 9 }}>
            {rows.map(({ h, r }) => (
              <Row key={h.id} gap={8}>
                <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: h.color + '30', alignItems: 'center', justifyContent: 'center' }}><HabitIcon icon={h.icon} size={15} color={h.color} /></View>
                <FadeText bg={c.card} size={13} wrap={{ width: 96 }}>{h.name}</FadeText>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.track, overflow: 'hidden' }}><View style={{ width: `${(r ?? 0) * 100}%`, height: '100%', backgroundColor: h.color }} /></View>
                <Txt size={12} w={600} style={{ width: 40, textAlign: 'right' }}>{pctText(r)}</Txt>
              </Row>
            ))}
          </View>
        </>
      )}
    </Card>
  )
}
