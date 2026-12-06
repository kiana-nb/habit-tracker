import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { Bell, ChevronLeft, ChevronRight } from 'lucide-react-native'
import type { CalendarMode } from '../lib/types'
import { addDays, dayNum, fromKey, gregDayNum, monthDays, monthLabel, satIndex, toKey, today, weekHeaders } from '../lib/date'
import { digits, isRtl } from '../lib/i18n'
import { Chip, Row, Tap, Txt } from './kit'
import { useTheme } from './theme'

/** Month grid that follows the calendar setting (Jalali, Gregorian or both). */
export function DatePicker({ value, onChange, cal, minDate, maxDate, marks, showMonth }: {
  value: string; onChange: (key: string) => void; cal: CalendarMode; minDate?: string; maxDate?: string; marks?: Set<string>
  /** A date key in the month to show first, when it is not the selected day's month. */
  showMonth?: string
}) {
  const { c } = useTheme()
  const [anchor, setAnchor] = useState(() => fromKey(showMonth ?? value))
  const days = useMemo(() => monthDays(anchor, cal), [anchor, cal])
  const lead = satIndex(days[0])
  const tKey = toKey(today())
  const Prev = isRtl() ? ChevronRight : ChevronLeft
  const Next = isRtl() ? ChevronLeft : ChevronRight
  const cells: (Date | null)[] = [...Array.from({ length: lead }, () => null), ...days]
  return (
    <View style={{ marginTop: 10, backgroundColor: c.surface, borderRadius: 14, padding: 10 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Tap style={{ padding: 6 }} disabled={!!minDate && toKey(days[0]) <= minDate} onPress={() => setAnchor(addDays(days[0], -1))}><Prev size={18} color={c.ink2} /></Tap>
        <Txt w={700}>{monthLabel(days[0], cal)}</Txt>
        <Tap style={{ padding: 6 }} onPress={() => setAnchor(addDays(days[days.length - 1], 1))}><Next size={18} color={c.ink2} /></Tap>
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {weekHeaders().map((w) => <Txt key={w} size={11.5} color={c.muted} style={{ width: '14.28%', textAlign: 'center', paddingVertical: 4 }}>{w}</Txt>)}
        {cells.map((d, i) => {
          if (!d) return <View key={'e' + i} style={{ width: '14.28%' }} />
          const k = toKey(d)
          const off = (!!minDate && k < minDate) || (!!maxDate && k > maxDate)
          const sel = k === value
          return (
            <Pressable key={k} disabled={off} onPress={() => onChange(k)} style={{ width: '14.28%', aspectRatio: 1.1, padding: 2 }}>
              <View style={{ flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.accent : 'transparent', borderWidth: k === tKey && !sel ? 1.5 : 0, borderColor: c.accent, opacity: off ? 0.3 : 1 }}>
                <Txt w={sel ? 700 : 500} color={sel ? c.onAccent : c.ink} style={{ textAlign: 'center' }}>{dayNum(d, cal)}</Txt>
                {cal === 'both' && <Txt size={9} color={sel ? c.onAccent : c.muted} style={{ textAlign: 'center' }}>{gregDayNum(d)}</Txt>}
                {marks?.has(k) && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: sel ? c.onAccent : c.accent }} />}
              </View>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** A chip showing a time; tapping it opens the native Android clock. Values are "HH:MM". */
export function TimeChip({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const { c } = useTheme()
  const open = () => {
    const [h, m] = value.split(':').map(Number)
    const d = new Date()
    d.setHours(h, m, 0, 0)
    DateTimePickerAndroid.open({
      value: d, mode: 'time', is24Hour: true,
      onChange: (e, x) => { if (e.type === 'set' && x) onChange(`${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`) },
    })
  }
  return <Chip on label={label ?? digits(value)} onPress={open} icon={<Bell size={13} color={c.accentInk} />} />
}
