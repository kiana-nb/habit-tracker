import { plain } from '../../lib/richtext'
import { useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronDown, ChevronLeft, ChevronRight, NotebookPen, Plus } from 'lucide-react-native'
import type { CalendarMode, Habit } from '../../lib/types'
import { addDays, dayNum, diffDays, fromKey, gregDayNum, isDue, longDate, monthDays, monthLabel, restReason, satIndex, toKey, today, weekdayName, weekHeaders } from '../../lib/date'
import { isRtl, num, t } from '../../lib/i18n'
import { isDoneOn, minutesOf, occursOn } from '../../lib/reminderItems'
import { sortHabits, useStore } from '../../lib/store'
import { Badge, Card, Chip, DayCell, FadeText, HabitIcon, Row, Seg, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { setUi, useUi } from '../../ui/uiState'
import { TaskRow } from '../../ui/TaskRow'
import { ItemTile, progressLabel, unitLabel } from '../../ui/libui'
import { ratio, tally, type CheckIns } from '../../ui/Heatmap'
import { ProgressCard } from '../../ui/ProgressCard'
import { TimeGrid, type GridEvent } from '../../ui/TimeGrid'
import { MoodIcon } from '../../ui/mood'
import { AddChooser, CalendarJumpSheet, HabitLogSheet, ReminderSheet } from '../../sheets'

type View_ = 'month' | 'week' | '3day' | 'day'

/** Months reachable by swiping on each side of the one first shown. */
const SPAN = 600
const CELL = 70

/** The first day of the month `n` months away from the base, in the chosen calendar. */
function monthPager(base: Date, cal: CalendarMode) {
  const seen = new Map<number, Date>([[0, monthDays(base, cal)[0]]])
  const first = (n: number): Date => {
    const hit = seen.get(n)
    if (hit) return hit
    const days = n > 0 ? monthDays(first(n - 1), cal) : null
    const d = days ? addDays(days[days.length - 1], 1) : monthDays(addDays(first(n + 1), -1), cal)[0]
    seen.set(n, d)
    return d
  }
  const offsetOf = (date: Date): number | null => {
    const key = toKey(monthDays(date, cal)[0])
    for (let n = 0; n <= SPAN; n++) {
      if (toKey(first(n)) === key) return n
      if (toKey(first(-n)) === key) return -n
    }
    return null
  }
  return { first, offsetOf }
}
const OFFSETS = Array.from({ length: SPAN * 2 + 1 }, (_, i) => i - SPAN)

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
  const [view, setView] = useState<View_>('month')
  const [anchor, setAnchor] = useState(() => fromKey(selected))
  const pager = useMemo(() => monthPager(anchor, cal), [cal]) // eslint-disable-line react-hooks/exhaustive-deps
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

  // Months are pages of a native horizontal list, so the swipe tracks the finger and settles without bouncing.
  const [pageWidth, setPageWidth] = useState(0)
  const list = useRef<FlatList<number>>(null)
  const shown = pager.offsetOf(anchor) ?? 0
  const goTo = (offset: number) => {
    if (Math.abs(offset) > SPAN) return
    // Far jumps are instant: animating across many months would show blank pages.
    list.current?.scrollToIndex({ index: offset + SPAN, animated: Math.abs(offset - shown) <= 1 })
    setAnchor(pager.first(offset))
  }
  // From the jump sheet: any month within reach, instantly. The sheet keeps the first copy of this function,
  // so it reads only refs and values that never change for this calendar.
  const jump = (key: string, pick: boolean) => {
    if (viewRef.current !== 'month') { setUi({ calDate: key }); return }
    const offset = pager.offsetOf(fromKey(key))
    if (offset === null) return
    list.current?.scrollToIndex({ index: offset + SPAN, animated: false })
    setAnchor(pager.first(offset))
    if (pick) setUi({ calDate: key })
  }
  const viewRef = useRef(view)
  viewRef.current = view
  const pagerRef = useRef(pager)
  pagerRef.current = pager
  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: unknown }[] }) => {
    const offset = viewableItems[0]?.item as number | undefined
    if (offset === undefined) return
    setAnchor(pagerRef.current.first(offset)) // cached per month, so repeats do not re-render
  }).current
  const viewability = useRef({ itemVisiblePercentThreshold: 60 }).current

  const dayCell = (d: Date) => {
    const k = toKey(d)
    const rems = remindersOn(d)
    const due = dueOn(k)
    const p = progress(d)
    const isSel = k === selected
    const events = [...due.map((x) => ({ id: x.id, title: x.title, done: false, lib: true })), ...rems.map((r) => ({ id: r.id, title: r.title, done: isDoneOn(r, d), lib: false }))]
    return (
      <Pressable key={k} onPress={() => { if (isSel) addFor(k); else { haptic('select'); select(k) } }} style={{ width: '14.28%', height: CELL, padding: 2 }}>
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
  }
  // Day, three-day and week views share one time grid; they move by their own length.
  const span = view === 'day' ? 1 : view === '3day' ? 3 : 7
  const gridStart = view === 'week' ? addDays(sel, -satIndex(sel)) : sel
  const gridDays = Array.from({ length: span }, (_, i) => addDays(gridStart, i))
  const shiftGrid = (n: number) => setUi({ calDate: toKey(addDays(sel, n * span)) })
  const eventsOn = (d: Date): GridEvent[] => {
    const k = toKey(d)
    const rems = remindersOn(d).map((r) => ({
      id: r.id, title: r.title, color: categories.find((x) => x.id === r.categoryId)?.color ?? c.accent, start: r.time, duration: r.duration ?? 0,
      done: isDoneOn(r, d), onPress: () => open(ReminderSheet, { reminder: r }),
    }))
    const hs = sorted.filter((h) => isDue(h, d)).map((h) => ({
      id: h.id, title: h.name, color: h.color, start: h.time ?? '', duration: h.duration ?? 0,
      done: (checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay, onPress: () => router.push(`/habit/${h.id}`),
    }))
    const due = dueOn(k).map((x) => ({ id: x.id, title: x.title, color: '#c9a85c', start: '', duration: 0, done: false, onPress: () => router.push(`/item/${x.id}`) }))
    return [...rems, ...hs, ...due]
  }
  const gridTitle = view === 'day' ? longDate(sel, cal) : monthLabel(gridDays[0], cal)

  const monthPage = ({ item }: { item: number }) => {
    const monthOf = monthDays(pager.first(item), cal)
    const cells = [...Array.from({ length: satIndex(monthOf[0]) }, () => null), ...monthOf]
    return (
      <View style={{ width: pageWidth, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' }}>
        {cells.map((d, i) => (d ? dayCell(d) : <View key={'e' + i} style={{ width: '14.28%', height: CELL }} />))}
      </View>
    )
  }

  const h2 = (s: string) => <Txt w={700} size={13} color={c.muted} style={{ marginTop: 14, marginBottom: 8 }}>{s}</Txt>

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Tap accessibilityLabel={t('calJump')} onPress={() => { haptic('select'); open(CalendarJumpSheet, { date: selected, cal, onGo: jump }) }} style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt w={700} size={26} numberOfLines={1} style={{ flexShrink: 1 }}>{view === 'month' ? monthLabel(days[0], cal) : gridTitle}</Txt>
          <ChevronDown size={20} color={c.muted} />
        </Tap>
        <Row gap={4}>
          <Tap style={{ padding: 8 }} onPress={() => (view === 'month' ? goTo(shown - 1) : shiftGrid(-1))}><Prev size={20} color={c.ink2} /></Tap>
          <Chip label={t('today')} onPress={() => { if (view === 'month') goTo(pager.offsetOf(tday) ?? 0); select(tKey) }} />
          <Tap style={{ padding: 8 }} onPress={() => (view === 'month' ? goTo(shown + 1) : shiftGrid(1))}><Next size={20} color={c.ink2} /></Tap>
        </Row>
      </Row>

      <View style={{ marginTop: 12 }}>
        <Seg value={view} onChange={(v) => { haptic('select'); if (v === 'month') setAnchor(sel); setView(v) }} options={[{ v: 'month', label: t('calMonth') }, { v: 'week', label: t('calWeek') }, { v: '3day', label: t('cal3Day') }, { v: 'day', label: t('calDay') }]} />
      </View>

      {view !== 'month' && (
        <Card style={{ marginTop: 12, padding: 6 }}>
          <TimeGrid days={gridDays} cal={cal} selected={selected} today={tKey} events={eventsOn} onPickDay={(k) => { haptic('select'); select(k) }}
            onAddAt={(k, time) => { haptic('select'); open(AddChooser, { date: k, time }) }} />
        </Card>
      )}

      {view === 'month' && <Card style={{ marginTop: 12, padding: 6 }}>
        <View onLayout={(e) => setPageWidth(e.nativeEvent.layout.width)}>
          <View style={{ flexDirection: 'row' }}>
            {weekHeaders().map((w) => <Txt key={w} size={11.5} color={c.muted} style={{ width: '14.28%', textAlign: 'center', paddingVertical: 5 }}>{w}</Txt>)}
          </View>
          {/* Six weeks tall for every month, so the page does not jump while swiping. */}
          <View style={{ height: CELL * 6 }}>
            {pageWidth > 0 && (
              <FlatList ref={list} key={`${cal}-${pageWidth}`} data={OFFSETS} renderItem={monthPage} keyExtractor={String}
                horizontal pagingEnabled showsHorizontalScrollIndicator={false} initialScrollIndex={shown + SPAN}
                getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
                initialNumToRender={1} maxToRenderPerBatch={2} windowSize={3}
                onViewableItemsChanged={onViewable} viewabilityConfig={viewability} onMomentumScrollEnd={() => haptic('select')} />
            )}
          </View>
        </View>
      </Card>}

      <Row style={{ justifyContent: 'space-between', marginTop: 18 }}>
        <Txt w={700} size={16} style={{ flex: 1 }}>{longDate(sel, cal)}</Txt>
        <Chip on label={t('add')} onPress={() => addFor(selected)} icon={<Plus size={14} color={c.accentInk} />} />
      </Row>

      {!selRems.length && !selHabits.length && (
        <Tap onPress={() => addFor(selected)} style={{ marginTop: 12, padding: 18, borderRadius: 14, backgroundColor: c.card, alignItems: 'center' }}>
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
            {canCheck ? <DayCell habit={h} date={sel} count={checkIns[h.id]?.[selected] ?? 0} isToday={selected === tKey} onTap={() => (h.unit ? open(HabitLogSheet, { habitId: h.id, date: selected }) : store.cycle(h, selected))} /> : <Txt color={c.faint}>·</Txt>}
          </View>
        </View>
      ))}

      {(dayLogs.length > 0 || selDue.length > 0) && h2(t('libTab'))}
      {selDue.map((it) => (
        <Tap key={it.id} onPress={() => router.push(`/item/${it.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, backgroundColor: c.card, marginBottom: 8, overflow: 'hidden' }}>
          <ItemTile item={it} cats={categories} size={40} />
          <View style={{ flex: 1 }}><Txt w={600} numberOfLines={1}>{it.title}</Txt><Txt size={12} color={c.muted} numberOfLines={1}>{t('libDueOn')} · {progressLabel(it, store.data.progress)}</Txt></View>
        </Tap>
      ))}
      {dayLogs.map((l) => {
        const it = items.find((x) => x.id === l.itemId)
        return it ? (
          <Tap key={l.id} onPress={() => router.push(`/item/${it.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, backgroundColor: c.card, marginBottom: 8, overflow: 'hidden' }}>
            <ItemTile item={it} cats={categories} size={40} />
            <View style={{ flex: 1 }}><Txt w={600} numberOfLines={1}>{it.title}</Txt><Txt size={12} color={c.muted} numberOfLines={1}>{progressLabel(it, store.data.progress)}</Txt></View>
            <Txt color={c.muted}>{l.amount > 0 ? '+' : ''}{num(l.amount)} {unitLabel(it.unit)}</Txt>
          </Tap>
        ) : null
      })}

      {canCheck && (
        <Tap onPress={() => router.push(`/journal/${selected}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: c.card, overflow: 'hidden' }}>
          <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#a092c430', alignItems: 'center', justifyContent: 'center' }}><NotebookPen size={17} color="#a092c4" /></View>
          <View style={{ flex: 1 }}>
            <Row gap={6}><Txt w={700}>{t('journal')}</Txt><MoodIcon m={journal[selected]?.mood} /></Row>
            <FadeText bg={c.card} size={13} color={c.muted}>{plain(journal[selected]?.text ?? '').trim() || t('journalPrompt')}</FadeText>
          </View>
        </Tap>
      )}

      <ProgressCard habits={sorted} checkIns={checkIns} cal={cal} anchor={sel} style={{ marginTop: 20 }} />
    </ScrollView>
  )
}

