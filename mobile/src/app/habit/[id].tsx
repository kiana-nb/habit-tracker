import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Bell, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Flame, Moon, NotebookPen, Pencil, Plus, TrendingUp, Trophy } from 'lucide-react-native'
import { addDays, dayNum, diffDays, fromKey, gregDayNum, isDue, monthDays, monthLabel, restReason, satIndex, scheduleLabel, shortDate, toKey, today, weekHeaders } from '../../lib/date'
import { digits, isRtl, num, t } from '../../lib/i18n'
import { stats, useStore } from '../../lib/store'
import { Badge, Btn, Card, Chip, Chips, Field, Hint, Row, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { Page, PageTabs, Stats } from '../../ui/Page'
import { Swipe } from '../../ui/Swipe'
import { DatePicker } from '../../ui/DatePicker'
import { ItemTile, progressLabel, statusLabel, trackOf, unitLabel } from '../../ui/libui'
import { HabitItemsSheet, HabitLogSheet, HabitSheet, LogSheet, PRI_COLOR } from '../../sheets'

type DTab = 'cal' | 'notes' | 'lib' | 'about'
const TABS: DTab[] = ['cal', 'notes', 'lib', 'about']

export default function HabitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const store = useStore()
  const { c } = useTheme()
  const open = useOpenSheet()
  const habit = store.data.habits.find((h) => h.id === id)
  const cal = store.data.settings.calendar
  // Months away from the current one.
  const [month, setMonth] = useState(0)
  const [tab, setTab] = useState<DTab>(() => (store.data.items.some((i) => i.habitIds?.includes(id)) ? 'lib' : 'cal'))
  if (!habit) return <Page><Hint>{t('habitNotFound')}</Hint></Page>
  const counts = store.data.checkIns[habit.id] ?? {}
  const s = stats(habit, counts)
  const tKey = toKey(today())
  const Prev = isRtl() ? ChevronRight : ChevronLeft
  const Next = isRtl() ? ChevronLeft : ChevronRight
  const cat = store.data.categories.find((x) => x.id === habit.categoryId)
  const skipped = restReason(habit, today()) === 'skip'
  const linked = store.data.items.filter((i) => i.habitIds?.includes(habit.id))
  const noteCount = Object.keys(store.data.notes[habit.id] ?? {}).length
  const monthAt = (n: number) => {
    let d = monthDays(today(), cal)
    for (let i = 0; i < Math.abs(n); i++) d = monthDays(addDays(n < 0 ? d[0] : d[d.length - 1], n < 0 ? -1 : 1), cal)
    return d
  }

  return (
    <Page footer={habit.unit ? <Btn label={`${t('logToday')} · ${t('amountOf', { a: counts[tKey] ?? 0, b: habit.schedule.timesPerDay, u: unitLabel(habit.unit) })}`} onPress={() => open(HabitLogSheet, { habitId: habit.id, date: tKey })} /> : undefined} actions={<Tap onPress={() => open(HabitSheet, { habit })} style={{ padding: 9, borderRadius: 20, overflow: 'hidden' }}><Pencil size={18} color={c.ink} /></Tap>}>
      <Row gap={14} style={{ marginTop: 8 }}>
        <Badge habit={habit} size={68} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt w={700} size={22}>{habit.name}</Txt>
          <Txt size={13} color={c.muted}>{habit.priority ? `P${habit.priority} · ` : ''}{scheduleLabel(habit)}</Txt>
          <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 4 }}>
            {cat && <Row gap={5}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cat.color }} /><Txt size={12.5} color={c.muted}>{cat.name}</Txt></Row>}
            {(isDue(habit, today()) || skipped) && (
              <Chip on={skipped} label={skipped ? t('restTodayOff') : t('restToday')} icon={<Moon size={13} color={c.muted} />}
                onPress={() => { haptic('select'); store.toggleSkip(habit.id, tKey) }} />
            )}
          </Row>
        </View>
      </Row>

      <Stats items={[
        { icon: Flame, color: '#e3895f', value: num(s.current), label: t('streak') },
        { icon: Trophy, color: '#c9a24a', value: num(s.best), label: t('best') },
        { icon: TrendingUp, color: c.accent, value: num(s.rate) + '%', label: t('last30') },
      ]} />

      <PageTabs value={tab} onChange={setTab} color={habit.color} tabs={[
        { v: 'cal', label: t('calTab') }, { v: 'notes', label: t('noteDay'), n: noteCount }, { v: 'lib', label: t('libTab'), n: linked.length }, { v: 'about', label: t('about') },
      ]} />

      <Swipe page={TABS.indexOf(tab)} min={0} max={TABS.length - 1} onPage={(i) => setTab(TABS[i])} render={(i) => { const tab = TABS[i]; return (
      <View style={{ minHeight: 320 }}>
      {tab === 'cal' && (
        <Swipe inner page={month} onPage={setMonth} render={(m) => {
        const days = monthAt(m)
        const cells = [...Array.from({ length: satIndex(days[0]) }, () => null), ...days]
        return (
        <Card style={{ padding: 12 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <Tap style={{ padding: 6 }} onPress={() => setMonth(m - 1)}><Prev size={18} color={c.ink2} /></Tap>
            <Txt w={700}>{monthLabel(days[0], cal)}</Txt>
            <Tap style={{ padding: 6 }} onPress={() => setMonth(m + 1)}><Next size={18} color={c.ink2} /></Tap>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {weekHeaders().map((w) => <Txt key={w} size={11.5} color={c.muted} style={{ width: '14.28%', textAlign: 'center', paddingBottom: 4 }}>{w}</Txt>)}
            {cells.map((d, i) => {
              if (!d) return <View key={'e' + i} style={{ width: '14.28%' }} />
              const k = toKey(d)
              const n = counts[k] ?? 0
              const full = n >= habit.schedule.timesPerDay
              const future = k > tKey
              const bg = full ? habit.color : n ? habit.color + '66' : isDue(habit, d) ? c.surface : 'transparent'
              return (
                <Pressable key={k} disabled={future} onPress={() => { haptic('tap'); if (habit.unit) open(HabitLogSheet, { habitId: habit.id, date: k }); else store.cycle(habit, k) }} style={{ width: '14.28%', aspectRatio: 1, padding: 2.5 }}>
                  <View style={{ flex: 1, borderRadius: 10, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: k === tKey ? 1.5 : 0, borderColor: c.ink2, opacity: future ? 0.35 : 1 }}>
                    {restReason(habit, d) && !n ? <Moon size={12} color={c.faint} /> : <Txt w={600} size={13} color={full ? '#fff' : c.ink} style={{ textAlign: 'center' }}>{dayNum(d, cal)}</Txt>}
                    {cal === 'both' && <Txt size={8.5} color={full ? '#fff' : c.muted} style={{ textAlign: 'center' }}>{gregDayNum(d)}</Txt>}
                    {!!store.data.notes[habit.id]?.[k] && <View style={{ position: 'absolute', top: 4, end: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: full ? '#fff' : c.warm }} />}
                  </View>
                </Pressable>
              )
            })}
          </View>
          <Row gap={12} style={{ flexWrap: 'wrap', marginTop: 10 }}>
            {[[c.surface, t('legendDue')], [habit.color + '66', t('legendPart')], [habit.color, t('legendFull')]].map(([bg, l]) => (
              <Row key={l} gap={5}><View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: bg }} /><Txt size={11.5} color={c.muted}>{l}</Txt></Row>
            ))}
            <Row gap={5}><Moon size={11} color={c.faint} /><Txt size={11.5} color={c.muted}>{t('legendRest')}</Txt></Row>
          </Row>
        </Card>
        ) }} />
      )}

      {tab === 'notes' && <DayNote habitId={habit.id} />}

      {tab === 'lib' && (
        <View>
          {!linked.length && <Hint>{t('habitLibEmpty')}</Hint>}
          {(['doing', 'someday', 'done'] as const).map((status) => {
            const group = linked.filter((it) => it.status === status)
            return group.length ? (
              <View key={status}>
                <Txt size={12.5} w={600} color={c.muted} style={{ marginBottom: 8, marginTop: 4 }}>{statusLabel(status)}</Txt>
                {group.map((it) => (
            <Card key={it.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Tap onPress={() => router.push(`/item/${it.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
                <ItemTile item={it} cats={store.data.categories} size={40} />
                <View style={{ flex: 1 }}><Txt w={600} numberOfLines={1}>{it.title}</Txt><Txt size={12} color={c.muted}>{progressLabel(it, store.data.progress)}</Txt></View>
              </Tap>
              {it.status !== 'done' && trackOf(it) !== 'none' ? <Tap onPress={() => open(LogSheet, { itemId: it.id })} style={{ padding: 12 }}><Plus size={18} color={c.accentInk} /></Tap> : null}
            </Card>
                ))}
              </View>
            ) : null
          })}
          <View style={{ alignItems: 'flex-start', marginTop: 4 }}>
            <Chip label={t('addContent')} icon={<Plus size={14} color={c.muted} />} onPress={() => open(HabitItemsSheet, { habitId: habit.id })} />
          </View>
        </View>
      )}

      {tab === 'about' && (
        <Card style={{ padding: 14, gap: 8 }}>
          <Row gap={6}><NotebookPen size={16} color={c.muted} /><Txt w={700}>{t('note')}</Txt></Row>
          <Txt color={habit.note ? c.ink : c.muted}>{habit.note || t('noNote')}</Txt>
          <Row gap={6} style={{ marginTop: 10 }}><Bell size={16} color={c.muted} /><Txt w={700}>{t('reminders')}</Txt></Row>
          {habit.reminders.length
            ? <Chips>{habit.reminders.map((r) => <Chip key={r} label={digits(r)} icon={<Bell size={12} color={c.muted} />} />)}</Chips>
            : <Txt color={c.muted}>{t('noReminders')}</Txt>}
          {habit.priority && <Txt size={12} color={PRI_COLOR[habit.priority]}>{t('priority')} P{habit.priority}</Txt>}
        </Card>
      )}
      </View>
      ) }} />
    </Page>
  )
}

/** A note for one day on this habit (today by default), saved as you type. */
function DayNote({ habitId }: { habitId: string }) {
  const store = useStore()
  const { c } = useTheme()
  const tKey = toKey(today())
  const [key, setKey] = useState(tKey)
  const [picking, setPicking] = useState(false)
  const cal = store.data.settings.calendar
  const mine = store.data.notes[habitId] ?? {}
  const recent = Object.keys(mine).filter((k) => k !== key).sort().reverse().slice(0, 6)
  const Prev = isRtl() ? ChevronRight : ChevronLeft
  const Next = isRtl() ? ChevronLeft : ChevronRight
  // The future has no notes.
  const move = (n: number) => { const next = toKey(addDays(fromKey(key), n)); if (next <= tKey) setKey(next) }
  return (
    <View>
      <Swipe inner page={diffDays(fromKey(key), today())} max={0} onPage={(n) => setKey(toKey(addDays(today(), n)))} render={(n) => { const key = toKey(addDays(today(), n)); return (
      <Row style={{ justifyContent: 'space-between' }}>
        <Tap style={{ padding: 8 }} onPress={() => move(-1)}><Prev size={18} color={c.ink2} /></Tap>
        <Tap onPress={() => setPicking(!picking)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 10, overflow: 'hidden' }}>
          <CalendarDays size={14} color={c.muted} />
          <Txt w={600}>{key === tKey ? t('today') + ' · ' : ''}{shortDate(fromKey(key), cal)}</Txt>
          <ChevronDown size={13} color={c.muted} />
        </Tap>
        <Tap style={{ padding: 8, opacity: key >= tKey ? 0.3 : 1 }} disabled={key >= tKey} onPress={() => move(1)}><Next size={18} color={c.ink2} /></Tap>
      </Row>
      ) }} />
      {picking && <DatePicker value={key} cal={cal} maxDate={tKey} marks={new Set(Object.keys(mine))} onChange={(k) => { setKey(k); setPicking(false) }} />}
      <Field multiline value={mine[key] ?? ''} onChangeText={(v) => store.setNote(habitId, key, v)} placeholder={t('noteTodayPh')} style={{ marginTop: 10, minHeight: 110, backgroundColor: c.card }} />
      {recent.length > 0 && (
        <View style={{ marginTop: 14, gap: 6 }}>
          <Txt size={12.5} color={c.muted} w={600}>{t('notesRecent')}</Txt>
          {recent.map((k) => (
            <Tap key={k} onPress={() => setKey(k)} style={{ padding: 10, borderRadius: 12, backgroundColor: c.card, overflow: 'hidden' }}>
              <Txt size={12} color={c.muted}>{shortDate(fromKey(k), cal)}</Txt>
              <Txt numberOfLines={2}>{mine[k]}</Txt>
            </Tap>
          ))}
        </View>
      )}
    </View>
  )
}
