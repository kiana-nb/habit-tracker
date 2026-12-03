import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft, ChevronRight, NotebookPen, Plus } from 'lucide-react-native'
import type { CalendarMode, Habit } from '../../lib/types'
import { addDays, dayNum, diffDays, fromKey, gregDayNum, isDue, longDate, monthDays, monthLabel, restReason, satIndex, toKey, today, weekdayName, weekHeaders } from '../../lib/date'
import { getLang, isRtl, num, t } from '../../lib/i18n'
import { isDoneOn, minutesOf, occursOn } from '../../lib/reminderItems'
import { sortHabits, useStore } from '../../lib/store'
import { Badge, Card, Chip, DayCell, FadeText, HabitIcon, Row, Seg, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { setUi, useUi } from '../../ui/uiState'
import { TaskRow } from '../../ui/TaskRow'
import { ItemTile } from '../../ui/libui'
import { MoodIcon } from '../../ui/mood'
import { AddChooser, ReminderSheet } from '../../sheets'

/** Month calendar: each day shows its tasks and how much of the day's habits were done; the selected day's plan is below. */
export default function CalendarScreen() {
  const store = useStore()
  const { habits, reminders, checkIns, settings, journal, categories, items, progress: logs, notes } = store.data
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const open = useOpenSheet()
  const { calDate: selected } = useUi()
  const cal = settings.calendar
  const tday = today()
  const tKey = toKey(tday)
  const [anchor, setAnchor] = useState(() => fromKey(selected))
  const days = useMemo(() => monthDays(anchor, cal), [anchor, cal])
  const Prev = isRtl() ? ChevronRight : ChevronLeft
  const Next = isRtl() ? ChevronLeft : ChevronRight
  const sorted = useMemo(() => sortHabits(habits), [habits])
  const remindersOn = (d: Date) => reminders.filter((r) => occursOn(r, d)).sort((a, b) => minutesOf(a.time) - minutesOf(b.time))
  const progress = (d: Date) => {
    if (diffDays(d, tday) > 0) return null
    const due = habits.filter((h) => isDue(h, d))
    if (!due.length) return null
    const k = toKey(d)
    return due.filter((h) => (checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay).length / due.length
  }
  const sel = fromKey(selected)
  const selRems = remindersOn(sel)
  const selHabits = sorted.filter((h) => isDue(h, sel) || restReason(h, sel))
  const canCheck = diffDays(sel, tday) <= 0
  const dayLogs = logs.filter((l) => l.date === selected)
  const dueOn = (k: string) => items.filter((i) => i.status === 'someday' && i.dueDate === k)
  const selDue = dueOn(selected)
  const select = (k: string) => setUi({ calDate: k })
  const addFor = (k: string) => open(AddChooser, { date: k })
  const cells = [...Array.from({ length: satIndex(days[0]) }, () => null), ...days]

  // The month follows the finger and slides to its neighbour; the arrows use the same motion.
  // Everything runs on the UI thread, so the movement does not wait for React.
  const { width } = useWindowDimensions()
  const x = useSharedValue(0)
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  const forward = isRtl() ? 1 : -1 // screen direction the old month leaves in when moving forward
  const enterFrom = useRef(0)
  const swap = (step: 1 | -1) => {
    enterFrom.current = -forward * step * width * 0.35
    setAnchor(step > 0 ? addDays(days[days.length - 1], 1) : addDays(days[0], -1))
  }
  // The new month starts sliding in only once it has been rendered.
  useLayoutEffect(() => {
    if (!enterFrom.current) return
    x.value = enterFrom.current
    x.value = withSpring(0, { damping: 22, stiffness: 240 })
    enterFrom.current = 0
  }, [anchor, x])
  // The month changes as soon as the finger lifts, then slides in; waiting for an exit animation felt stuck.
  const turn = (step: 1 | -1) => {
    haptic('select')
    swap(step)
  }
  const swipe = Gesture.Pan().activeOffsetX([-12, 12]).failOffsetY([-14, 14])
    .onUpdate((e) => { x.value = e.translationX })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > width * 0.2 || Math.abs(e.velocityX) > 500) scheduleOnRN(turn, Math.sign(e.translationX) === forward ? 1 : -1)
      else x.value = withSpring(0)
    })
    // A cancelled swipe must not leave the grid off to one side.
    .onFinalize((_e, success) => { if (!success) x.value = withSpring(0) })
  const h2 = (s: string) => <Txt w={700} size={13} color={c.muted} style={{ marginTop: 14, marginBottom: 8 }}>{s}</Txt>

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt w={700} size={26}>{monthLabel(days[0], cal)}</Txt>
        <Row gap={4}>
          <Tap style={{ padding: 8 }} onPress={() => turn(-1)}><Prev size={20} color={c.ink2} /></Tap>
          <Chip label={t('today')} onPress={() => { setAnchor(tday); select(tKey) }} />
          <Tap style={{ padding: 8 }} onPress={() => turn(1)}><Next size={20} color={c.ink2} /></Tap>
        </Row>
      </Row>

      <Card style={{ marginTop: 12, padding: 6 }}>
        <GestureDetector gesture={swipe}>
        <View collapsable={false} style={{ overflow: 'hidden' }}>
        <Animated.View style={[{ flexDirection: 'row', flexWrap: 'wrap' }, slideStyle]}>
          {weekHeaders().map((w) => <Txt key={w} size={11.5} color={c.muted} style={{ width: '14.28%', textAlign: 'center', paddingVertical: 5 }}>{w}</Txt>)}
          {cells.map((d, i) => {
            if (!d) return <View key={'e' + i} style={{ width: '14.28%' }} />
            const k = toKey(d)
            const rems = remindersOn(d)
            const due = dueOn(k)
            const p = progress(d)
            const isSel = k === selected
            const events = [...due.map((x) => ({ id: x.id, title: x.title, done: false, lib: true })), ...rems.map((r) => ({ id: r.id, title: r.title, done: isDoneOn(r, d), lib: false }))]
            return (
              <Pressable key={k} onPress={() => { if (isSel) addFor(k); else { haptic('select'); select(k) } }} style={{ width: '14.28%', height: 74, padding: 2 }}>
                <View style={{ flex: 1, borderRadius: 10, padding: 3, backgroundColor: isSel ? c.accentSoft : 'transparent', borderWidth: k === tKey ? 1.5 : 0, borderColor: c.accent }}>
                  <Row gap={2} style={{ justifyContent: 'center' }}>
                    <Txt w={k === tKey || isSel ? 700 : 500} size={13} color={d.getDay() === 5 ? c.warm : c.ink} style={{ textAlign: 'center' }}>{dayNum(d, cal)}</Txt>
                    {cal === 'both' && <Txt size={8.5} color={c.muted}>{gregDayNum(d)}</Txt>}
                  </Row>
                  {events.slice(0, 2).map((e) => (
                    <View key={e.id} style={{ borderRadius: 3, paddingHorizontal: 2, marginTop: 1.5, backgroundColor: e.lib ? '#c9a85c33' : c.accent + '26', opacity: e.done ? 0.5 : 1 }}>
                      <Txt size={8.5} numberOfLines={1} ellipsizeMode="clip" color={c.ink2}>{e.title}</Txt>
                    </View>
                  ))}
                  {events.length > 2 && <Txt size={8.5} color={c.muted} style={{ textAlign: 'center' }}>+{num(events.length - 2)}</Txt>}
                  <View style={{ flex: 1 }} />
                  <Row gap={2} style={{ justifyContent: 'center' }}>
                    {journal[k] && <NotebookPen size={8} color={c.muted} />}
                    {p !== null && <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: c.track, overflow: 'hidden' }}><View style={{ width: `${Math.round(p * 100)}%`, height: '100%', backgroundColor: c.accent }} /></View>}
                  </Row>
                </View>
              </Pressable>
            )
          })}
        </Animated.View>
        </View>
        </GestureDetector>
      </Card>

      <Row style={{ justifyContent: 'space-between', marginTop: 18 }}>
        <Txt w={700} size={16} style={{ flex: 1 }}>{longDate(sel, cal)}</Txt>
        <Chip on label={t('add')} onPress={() => addFor(selected)} icon={<Plus size={14} color={c.accentInk} />} />
      </Row>

      {!selRems.length && !selHabits.length && (
        <Tap onPress={() => addFor(selected)} style={{ marginTop: 12, padding: 18, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, alignItems: 'center' }}>
          <Txt color={c.muted}>{t('dayEmpty')}</Txt>
        </Tap>
      )}
      {selRems.length > 0 && h2(t('remTab'))}
      {selRems.map((r) => <TaskRow key={r.id} r={r} day={sel} categories={categories} onToggle={() => store.toggleReminder(r.id, selected)} onEdit={() => open(ReminderSheet, { reminder: r })} />)}

      {selHabits.length > 0 && h2(t('habitsH'))}
      {selHabits.map((h) => (
        <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, marginBottom: 8, overflow: 'hidden' }}>
          <Tap onPress={() => router.push(`/habit/${h.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
            <Badge habit={h} size={40} />
            <View style={{ flex: 1 }}>
              <FadeText bg={c.card} w={600}>{h.name}</FadeText>
              {!!notes[h.id]?.[selected] && <FadeText bg={c.card} size={12} color={c.muted}>{notes[h.id][selected]}</FadeText>}
            </View>
          </Tap>
          <View style={{ paddingHorizontal: 10 }}>
            {canCheck ? <DayCell habit={h} date={sel} count={checkIns[h.id]?.[selected] ?? 0} isToday={selected === tKey} onTap={() => store.cycle(h, selected)} /> : <Txt color={c.faint}>·</Txt>}
          </View>
        </View>
      ))}

      {(dayLogs.length > 0 || selDue.length > 0) && h2(t('libTab'))}
      {selDue.map((it) => (
        <Tap key={it.id} onPress={() => router.push(`/item/${it.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, backgroundColor: c.card, marginBottom: 8, overflow: 'hidden' }}>
          <ItemTile item={it} cats={categories} size={40} />
          <View style={{ flex: 1 }}><Txt w={600} numberOfLines={1}>{it.title}</Txt><Txt size={12} color={c.muted}>{t('libDueOn')}</Txt></View>
        </Tap>
      ))}
      {dayLogs.map((l) => {
        const it = items.find((x) => x.id === l.itemId)
        return it ? (
          <Tap key={l.id} onPress={() => router.push(`/item/${it.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, backgroundColor: c.card, marginBottom: 8, overflow: 'hidden' }}>
            <ItemTile item={it} cats={categories} size={40} />
            <Txt w={600} numberOfLines={1} style={{ flex: 1 }}>{it.title}</Txt>
            <Txt color={c.muted}>{l.amount > 0 ? '+' : ''}{num(l.amount)}</Txt>
          </Tap>
        ) : null
      })}

      {canCheck && (
        <Tap onPress={() => router.push(`/journal/${selected}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: c.card, overflow: 'hidden' }}>
          <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#a092c430', alignItems: 'center', justifyContent: 'center' }}><NotebookPen size={17} color="#a092c4" /></View>
          <View style={{ flex: 1 }}>
            <Row gap={6}><Txt w={700}>{t('journal')}</Txt><MoodIcon m={journal[selected]?.mood} /></Row>
            <FadeText bg={c.card} size={13} color={c.muted}>{journal[selected]?.text.trim() || t('journalPrompt')}</FadeText>
          </View>
        </Tap>
      )}

      <ProgressCard habits={sorted} checkIns={checkIns} cal={cal} anchor={sel} month={days} />
    </ScrollView>
  )
}

type Period = 'week' | 'month' | 'year'
type CheckIns = Record<string, Record<string, number>>

function tally(habits: Habit[], checkIns: CheckIns, days: Date[]) {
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
const ratio = (x: { due: number; done: number }) => (x.due ? x.done / x.due : null)
const pctText = (r: number | null) => (r === null ? '–' : num(Math.round(r * 100)) + '%')

/** Week, month and year progress: an overall rate, a bar per day (or month), and each habit's rate. */
function ProgressCard({ habits, checkIns, cal, anchor, month }: { habits: Habit[]; checkIns: CheckIns; cal: CalendarMode; anchor: Date; month: Date[] }) {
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
    return months.map((ds, i) => ({
      key: toKey(ds[0]), label: getLang() === 'fa' ? (i % 3 === 2 ? monthLabel(ds[0], cal).split(' ')[0] : '') : monthLabel(ds[0], cal).split(' ')[0].slice(0, 3), days: ds,
      now: ds.some((d) => toKey(d) === tKey),
    }))
  }, [period, anchor, month, cal, tKey])
  const total = tally(habits, checkIns, cols.flatMap((x) => x.days))
  const bars = cols.map((x) => ({ ...x, r: ratio(tally(habits, checkIns, x.days)) }))
  const rows = habits.map((h) => ({ h, r: ratio(total.per.get(h.id) ?? { due: 0, done: 0 }) })).filter((x) => x.r !== null)
  return (
    <Card style={{ marginTop: 20, padding: 14 }}>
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
