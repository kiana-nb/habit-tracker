import { useState } from 'react'
import { Image, Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle } from 'react-native-svg'
import { NestableDraggableFlatList, NestableScrollContainer, type RenderItemParams } from 'react-native-draggable-flatlist'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, GripVertical, Library as LibraryIcon, ListTodo, Moon, NotebookPen, Plus, Settings2, Sparkles, Sun, Sunset } from 'lucide-react-native'
import type { Habit, HomeSection, LibItem, Reminder } from '../../lib/types'
import { addDays, dayNum, gregDayNum, isDue, isParked, longDate, scheduleLabel, toKey, today, weekdayName, weekdayShort } from '../../lib/date'
import { isRtl, num, t } from '../../lib/i18n'
import { sortHabits, useStore } from '../../lib/store'
import { isDoneOn, minutesOf, occursOn } from '../../lib/reminderItems'
import { SPRITES } from '../../lib/sprites'
import { Badge, Card, Chip, DayCell, FadeText, Field, Row, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { setUi, useUi } from '../../ui/uiState'
import { useConfirm, useMenu } from '../../ui/Confirm'
import { SwipeRow } from '../../ui/SwipeRow'
import { TaskRow } from '../../ui/TaskRow'
import { progressOf } from '../../lib/library'
import { Bar, ItemTile, LinkedItems, doingItems, look, pctText, progressLabel } from '../../ui/libui'
import { CategoriesSheet, GreetIconSheet, HabitLogSheet, HabitSheet, LogSheet, PRI_COLOR, ReminderSheet, ViewSheet, viewLabel } from '../../sheets'
import { MoodIcon } from '../../ui/mood'
import { homeOrder } from '../../ui/nav'

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return { text: t('greetNight'), I: Moon }
  if (h < 12) return { text: t('greetMorning'), I: Sparkles }
  if (h < 17) return { text: t('greetNoon'), I: Sun }
  return { text: t('greetEvening'), I: Sunset }
}

/** Activity ring for today's completion. */
function Ring({ pct }: { pct: number }) {
  const { c } = useTheme()
  const size = 74, stroke = 9, r = (size - stroke) / 2, circ = 2 * Math.PI * r
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c.track} strokeWidth={stroke} />
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c.accent} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      <Txt w={700} size={17}>{num(Math.round(pct * 100))}<Txt size={11} color={c.muted}>%</Txt></Txt>
    </View>
  )
}

export default function Today() {
  const store = useStore()
  const { data } = store
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const open = useOpenSheet()
  const { todayCat } = useUi()
  const cat = data.categories.some((x) => x.id === todayCat) ? todayCat : null
  const tday = today()
  const tKey = toKey(tday)
  const view = data.settings.homeView
  const isGrid = view === 'grid'
  const span = view === 'day' || isGrid ? 1 : view === '3d' ? 3 : 7
  const days = Array.from({ length: span }, (_, i) => addDays(tday, i - span + 1))
  // A week does not fit beside the name, so it gets its own full-width line under it.
  const stacked = view === 'week'
  const cellW = view === 'day' ? 46 : 40
  const cellStyle = stacked ? { flex: 1, alignItems: 'center' as const } : { width: cellW, alignItems: 'center' as const }
  const week = Array.from({ length: 7 }, (_, i) => addDays(tday, i - 6))
  const all = sortHabits(data.habits).filter((h) => !isParked(h))
  const inCat = (id?: string) => !cat || id === cat
  const habits = all.filter((h) => inCat(h.categoryId))
  const continuing = doingItems(data)
  const cal = data.settings.calendar

  const tap = (h: Habit, d: Date) => {
    if (h.unit) return open(HabitLogSheet, { habitId: h.id, date: toKey(d) })
    const key = toKey(d)
    const next = ((data.checkIns[h.id]?.[key] ?? 0) + 1) % (h.schedule.timesPerDay + 1)
    store.cycle(h, key)
    // Finishing a habit that has a linked library item offers to log progress on it.
    if (next === h.schedule.timesPerDay && key === tKey) {
      const linked = continuing.find((it) => it.habitIds?.includes(h.id))
      if (linked) open(LogSheet, { itemId: linked.id })
    }
  }
  const tapTask = (r: Reminder) => {
    const wasDone = isDoneOn(r, tday)
    store.toggleReminder(r.id, tKey)
    const linked = continuing.find((it) => it.taskIds?.includes(r.id))
    if (!wasDone && linked) open(LogSheet, { itemId: linked.id })
  }

  const dueToday = all.filter((h) => isDue(h, tday))
  const doneToday = dueToday.filter((h) => (data.checkIns[h.id]?.[tKey] ?? 0) >= h.schedule.timesPerDay)
  const pct = dueToday.length ? doneToday.length / dueToday.length : 0
  const weekPct = week.map((d) => {
    const due = all.filter((h) => isDue(h, d))
    const k = toKey(d)
    return { d, p: due.length ? due.filter((h) => (data.checkIns[h.id]?.[k] ?? 0) >= h.schedule.timesPerDay).length / due.length : 0 }
  })
  const g = greeting()
  const greetIcon = data.settings.greetIcon
  const tasks = data.reminders
    .filter((r) => occursOn(r, tday) && inCat(r.categoryId))
    .sort((a, b) => Number(isDoneOn(a, tday)) - Number(isDoneOn(b, tday)) || minutesOf(a.time) - minutesOf(b.time) || a.createdAt - b.createdAt)
  const [quick, setQuick] = useState('')
  const addQuick = () => {
    if (!quick.trim()) return
    store.upsertReminder({ title: quick.trim(), date: tKey, time: '', repeat: 'none', categoryId: cat ?? undefined })
    setQuick('')
    haptic('tap')
  }
  // Content that belongs to a habit shows under that habit instead.
  const loose = continuing.filter((i) => !i.habitIds?.some((id) => all.some((h) => h.id === id)))
  const openHabit = (id: string) => router.push(`/habit/${id}`)
  const openItem = (id: string) => router.push(`/item/${id}`)
  const Go = isRtl() ? ChevronLeft : ChevronRight

  // Linked items stay folded under their habit until asked for.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const habitRow = (h: Habit, drag?: () => void, active?: boolean) => {
    const linked = data.items.filter((i) => i.status !== 'done' && i.habitIds?.includes(h.id))
    const due = isDue(h, tday)
    return (
      <SwipeRow key={h.id} name={h.name} onEdit={() => open(HabitSheet, { habit: h })} onDelete={() => store.deleteHabit(h.id)}>
      <View style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: active ? c.accent : c.line, marginBottom: 8, overflow: 'hidden', elevation: active ? 6 : 0 }}>
        <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'stretch' : 'center' }}>
        <Tap onPress={() => openHabit(h.id)} onLongPress={drag} delayLongPress={350} style={{ flex: stacked ? undefined : 1, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10, opacity: due ? 1 : 0.55 }}>
          <Badge habit={h} size={42} />
          <View style={{ flex: 1 }}>
            <FadeText bg={c.card} w={600} size={15.5}>{h.name}</FadeText>
            <Row gap={5}>
              {h.priority && <Txt size={11} w={700} color={PRI_COLOR[h.priority]}>P{h.priority}</Txt>}
              <FadeText bg={c.card} size={12.5} color={c.muted} wrap={{ flex: 1 }}>{scheduleLabel(h)}</FadeText>
            </Row>
          </View>
        </Tap>
        <View style={[stacked ? { flexDirection: 'row', paddingHorizontal: 6, paddingBottom: 10 } : { flexDirection: 'row', paddingEnd: 6 }, { opacity: due ? 1 : 0.55 }]}>
          {days.map((d, i) => (
            <View key={i} style={cellStyle}>
              <DayCell habit={h} date={d} size={34} count={data.checkIns[h.id]?.[toKey(d)] ?? 0} isToday={i === span - 1} onTap={() => tap(h, d)} />
            </View>
          ))}
        </View>
        </View>
        {linked.length > 0 && (
          <Tap onPress={() => { haptic('select'); setExpanded((x) => ({ ...x, [h.id]: !x[h.id] })) }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 7, borderTopWidth: 0.5, borderColor: c.line }}>
            {linked.slice(0, 3).map((it) => <ItemTile key={it.id} item={it} cats={data.categories} size={22} />)}
            <Txt size={12.5} color={c.muted} numberOfLines={1} style={{ flex: 1 }}>{linked.length === 1 ? linked[0].title : t('linkedCount', { n: num(linked.length) })}</Txt>
            <ChevronDown size={15} color={c.faint} style={{ transform: [{ rotate: expanded[h.id] ? '180deg' : '0deg' }] }} />
          </Tap>
        )}
        {expanded[h.id] && linked.map((it) => {
          const p = progressOf(it, data.progress)
          return (
            <Tap key={it.id} onPress={() => openItem(it.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 0.5, borderColor: c.line }}>
              <ItemTile item={it} cats={data.categories} size={28} />
              <View style={{ flex: 1 }}>
                <FadeText bg={c.card} size={13}>{it.title}</FadeText>
                {p.pct !== null && <Bar pct={p.pct} color={look(it, data.categories).color} />}
              </View>
              {p.pct !== null && <Txt size={12} color={c.muted}>{pctText(p.pct)}</Txt>}
            </Tap>
          )
        })}
      </View>
      </SwipeRow>
    )
  }

  const [ask, confirmSheet] = useConfirm()
  const [menu, menuSheet] = useMenu()
  // Grid tiles have no swipe, so a long press offers the same actions.
  const habitMenu = (h: Habit) => {
    const at = habits.findIndex((x) => x.id === h.id)
    const move = (to: number) => { const ids = all.map((x) => x.id); const i = ids.indexOf(h.id), j = ids.indexOf(habits[to].id); [ids[i], ids[j]] = [ids[j], ids[i]]; store.reorder(ids) }
    haptic('select')
    menu({ title: h.name, actions: [
      { label: t('edit'), onPress: () => open(HabitSheet, { habit: h }) },
      ...(at > 0 ? [{ label: t('moveEarlier'), onPress: () => move(at - 1) }] : []),
      ...(at < habits.length - 1 ? [{ label: t('moveLater'), onPress: () => move(at + 1) }] : []),
      { label: t('swipeDelete'), danger: true, onPress: () => ask({ title: h.name, message: t('swipeWarn'), onConfirm: () => store.deleteHabit(h.id) }) },
    ] })
  }
  const tile = (h: Habit) => {
    const n = data.checkIns[h.id]?.[tKey] ?? 0
    return (
      <View key={h.id} style={{ width: '48.5%', backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, padding: 12, marginBottom: 10, opacity: isDue(h, tday) ? 1 : 0.6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge habit={h} size={40} />
          <DayCell habit={h} date={tday} count={n} isToday onTap={() => tap(h, tday)} />
        </Row>
        <Pressable onPress={() => openHabit(h.id)} onLongPress={() => habitMenu(h)} delayLongPress={350} style={{ marginTop: 10 }}>
          <FadeText bg={c.card} w={600}>{h.name}</FadeText>
          <FadeText bg={c.card} size={12} color={c.muted}>{scheduleLabel(h)}</FadeText>
        </Pressable>
        <Row gap={4} style={{ marginTop: 8 }}>
          {week.map((d) => {
            const x = data.checkIns[h.id]?.[toKey(d)] ?? 0
            const bg = x >= h.schedule.timesPerDay ? h.color : x > 0 ? h.color + '66' : isDue(h, d) ? c.track : 'transparent'
            return <View key={toKey(d)} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: bg }} />
          })}
        </Row>
      </View>
    )
  }

  const sectionHead = (Icon: typeof ListTodo, title: string, end?: React.ReactNode) => (
    <Row style={{ justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }}>
      <Row gap={7}><Icon size={18} color={c.ink2} /><Txt w={700} size={18}>{title}</Txt></Row>
      {end}
    </Row>
  )

  const dayHeads = (
    <View style={{ flexDirection: 'row', paddingEnd: stacked ? 0 : 6 }}>
      {days.map((d, i) => {
        const isT = i === span - 1
        return (
          <View key={i} style={cellStyle}>
            <Txt size={10.5} color={isT ? c.accentInk : c.muted} w={isT ? 700 : 500} numberOfLines={1} style={{ textAlign: 'center' }}>
              {isT && !stacked ? t('today') : weekdayShort(d)}
            </Txt>
            <Txt size={13} w={700} color={isT ? c.accentInk : c.ink2} style={{ textAlign: 'center' }}>{dayNum(d, cal)}</Txt>
            {cal === 'both' && <Txt size={9} color={c.muted} style={{ textAlign: 'center' }}>{gregDayNum(d)}</Txt>}
          </View>
        )
      })}
    </View>
  )

  const sections: Record<HomeSection, React.ReactNode> = {
    habits: (
      <View key="habits">
        <Row style={{ marginTop: 22, marginBottom: 8 }}>
          <Tap onPress={() => open(ViewSheet, {})} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
            <Txt w={700} size={18}>{t('myHabits')}</Txt>
            <Txt size={13} color={c.muted}>{viewLabel(view)}</Txt>
            <ChevronDown size={14} color={c.muted} />
          </Tap>
          {!isGrid && !stacked && dayHeads}
        </Row>
        {stacked && <View style={{ paddingHorizontal: 6.5, marginBottom: 8 }}>{dayHeads}</View>}
        {all.length === 0 && (
          <Tap onPress={() => open(HabitSheet, { categoryId: cat ?? undefined })} style={{ padding: 22, borderRadius: 16, backgroundColor: c.card, alignItems: 'center' }}>
            <Txt color={c.muted}>{t('empty')}</Txt>
          </Tap>
        )}
        {all.length > 0 && habits.length === 0 && <Txt color={c.muted} style={{ textAlign: 'center', padding: 12 }}>{t('dayEmpty')}</Txt>}
        {isGrid ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{habits.map(tile)}</View>
        ) : cat ? (
          habits.map((h) => <View key={h.id}>{habitRow(h)}</View>)
        ) : (
          <NestableDraggableFlatList extraData={expanded} data={habits} keyExtractor={(h: Habit) => h.id} activationDistance={12}
            onDragBegin={() => haptic('select')}
            onDragEnd={({ data: next }: { data: Habit[] }) => { store.reorder(next.map((h) => h.id)); haptic('tap') }}
            renderItem={({ item, drag, isActive }: RenderItemParams<Habit>) => habitRow(item, drag, isActive)} />
        )}
        {habits.length > 1 && !cat && !isGrid && (
          <Row gap={5} style={{ justifyContent: 'center', marginTop: 2 }}><GripVertical size={13} color={c.faint} /><Txt size={12} color={c.faint}>{t('dragHint')}</Txt></Row>
        )}
      </View>
    ),
    journal: (
      <Tap key="journal" onPress={() => router.push(`/journal/${tKey}`)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 14, borderRadius: 16, backgroundColor: c.card, borderWidth: 0.5, borderColor: c.line, overflow: 'hidden' }}>
        <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#a092c430', alignItems: 'center', justifyContent: 'center' }}><NotebookPen size={17} color="#a092c4" /></View>
        <View style={{ flex: 1 }}>
          <Row gap={6}><Txt w={700}>{t('journalToday')}</Txt>{data.journal[tKey]?.mood && <MoodIcon m={data.journal[tKey].mood} size={15} />}</Row>
          <FadeText bg={c.card} size={13} color={c.muted}>{data.journal[tKey]?.text.trim() || t('journalPrompt')}</FadeText>
        </View>
        <Go size={18} color={c.faint} />
      </Tap>
    ),
    continue: loose.length > 0 ? (
      <View key="continue">
        {sectionHead(LibraryIcon, t('libContinue'))}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {loose.map((it: LibItem) => (
            <View key={it.id} style={{ width: 230, flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, overflow: 'hidden' }}>
              <Tap onPress={() => openItem(it.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
                <ItemTile item={it} cats={data.categories} size={40} />
                <View style={{ flex: 1 }}>
                  <FadeText bg={c.card} w={600}>{it.title}</FadeText>
                  <FadeText bg={c.card} size={12} color={c.muted}>{progressLabel(it, data.progress)}</FadeText>
                </View>
              </Tap>
              <Tap onPress={() => open(LogSheet, { itemId: it.id })} style={{ padding: 10 }}><Plus size={18} color={c.accentInk} /></Tap>
            </View>
          ))}
        </ScrollView>
      </View>
    ) : null,
    tasks: (
      <View key="tasks">
        {sectionHead(ListTodo, t('tasksToday'), tasks.length > 0 ? <Txt color={c.muted} w={600}>{num(tasks.filter((r) => isDoneOn(r, tday)).length)}/{num(tasks.length)}</Txt> : undefined)}
        {tasks.map((r) => (
          <TaskRow key={r.id} r={r} day={tday} categories={data.categories} onToggle={() => tapTask(r)} onEdit={() => open(ReminderSheet, { reminder: r })}
            linked={<LinkedItems items={data.items.filter((i) => i.taskIds?.includes(r.id))} logs={data.progress} cats={data.categories} />} />
        ))}
        <Row style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, paddingStart: 12 }}>
          <Plus size={18} color={c.muted} />
          <Field value={quick} onChangeText={setQuick} placeholder={t('taskTodayPh')} onSubmitEditing={addQuick} returnKeyType="done" submitBehavior="submit"
            style={{ flex: 1, borderWidth: 0, backgroundColor: 'transparent' }} />
          {!!quick.trim() && <Chip on label={t('taskAdd')} onPress={addQuick} style={{ marginEnd: 8 }} />}
        </Row>
      </View>
    ),
  }

  return (
    <>
    {confirmSheet}
    {menuSheet}
    <NestableScrollContainer style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled">
      <Row gap={6}><CalendarDays size={14} color={c.muted} /><Txt size={13} color={c.muted}>{longDate(tday, cal)}</Txt></Row>
      <Row style={{ marginTop: 4 }}>
        <Txt w={700} size={30} style={{ flexShrink: 1 }}>{g.text}</Txt>
        <Pressable onPress={() => open(GreetIconSheet, { auto: <g.I size={24} color={c.warm} /> })} hitSlop={8} style={{ padding: 4 }}>
          {greetIcon && SPRITES[greetIcon] ? <Image source={SPRITES[greetIcon]} resizeMode="contain" style={{ width: 36, height: 36 }} /> : <g.I size={26} color={c.warm} strokeWidth={2} />}
        </Pressable>
      </Row>

      <Card style={{ marginTop: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Ring pct={pct} />
        <View style={{ flex: 1 }}>
          <Txt size={12} color={c.muted}>{t('todayProgress')}</Txt>
          <Txt w={700} size={17}>{t('of', { a: doneToday.length, b: dueToday.length })}</Txt>
          <Txt size={12.5} color={c.muted} numberOfLines={2}>
            {dueToday.length === 0 ? t('nothingDue') : doneToday.length >= dueToday.length ? t('allDoneMsg') : t('leftMsg', { n: dueToday.length - doneToday.length })}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'flex-end' }}>
          {weekPct.map(({ d, p }, i) => (
            <View key={i} style={{ alignItems: 'center', gap: 3 }}>
              <View style={{ width: 8, height: 38, borderRadius: 4, backgroundColor: c.track, justifyContent: 'flex-end', overflow: 'hidden' }}>
                <View style={{ height: `${Math.max(p, 0.04) * 100}%`, backgroundColor: i === 6 ? c.accent : c.accent + '88', borderRadius: 4 }} />
              </View>
              <Txt size={9.5} color={i === 6 ? c.accentInk : c.muted}>{weekdayName(d.getDay(), 'narrow')}</Txt>
            </View>
          ))}
        </View>
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14, marginHorizontal: -16 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 16 }}>
        <Chip label={t('all')} on={!cat} onPress={() => setUi({ todayCat: null })} />
        {data.categories.map((x) => (
          <Chip key={x.id} label={x.name} on={cat === x.id} color={x.color} onPress={() => setUi({ todayCat: cat === x.id ? null : x.id })}
            icon={<View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.color }} />} />
        ))}
        <Chip onPress={() => open(CategoriesSheet, {})} label={data.categories.length ? undefined : t('newCategory')}
          icon={data.categories.length ? <Settings2 size={15} color={c.muted} /> : <Plus size={14} color={c.muted} />} />
      </ScrollView>

      {homeOrder(data.settings.homeOrder).filter((s) => !data.settings.homeHidden?.includes(s)).map((s) => sections[s])}
    </NestableScrollContainer>
    </>
  )
}

