import { useState } from 'react'
import { View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronDown, Plus } from 'lucide-react-native'
import type { Reminder } from '../../lib/types'
import { addDays, diffDays, fromKey, shortDate, toKey, today } from '../../lib/date'
import { num, t } from '../../lib/i18n'
import { isDoneOn, minutesOf, nextOccurrence, occursOn } from '../../lib/reminderItems'
import { useStore } from '../../lib/store'
import { Chip, Field, Row, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { TaskRow } from '../../ui/TaskRow'
import { LinkedItems } from '../../ui/libui'
import { ReminderSheet } from '../../sheets'

type Item =
  | { type: 'head'; key: string; title: string; warn?: boolean }
  | { type: 'task'; key: string; r: Reminder; day: Date; label?: string }
  | { type: 'quick'; key: string }
  | { type: 'doneToggle'; key: string; n: number }
  | { type: 'empty'; key: string }

const byTime = (a: Reminder, b: Reminder) => minutesOf(a.time) - minutesOf(b.time)

export default function Tasks() {
  const store = useStore()
  const { reminders, settings, categories, items, progress } = store.data
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const open = useOpenSheet()
  const cal = settings.calendar
  const tday = today()
  const [showDone, setShowDone] = useState(false)
  const [quick, setQuick] = useState('')
  const rel = (d: Date) => { const n = diffDays(d, tday); return n === 0 ? t('dToday') : n === 1 ? t('dTomorrow') : shortDate(d, cal) }
  const addQuick = () => {
    if (!quick.trim()) return
    store.upsertReminder({ title: quick.trim(), date: '', time: '', repeat: 'none' })
    setQuick('')
    haptic('tap')
  }

  const overdue = reminders.filter((r) => r.repeat === 'none' && !r.done && !!r.date && fromKey(r.date) < tday)
  const undated = reminders.filter((r) => !r.date && !r.done)
  const todays = reminders.filter((r) => occursOn(r, tday)).sort(byTime)
  const upcoming = reminders
    .filter((r) => !(r.repeat === 'none' && r.done))
    .map((r) => ({ r, d: nextOccurrence(r, addDays(tday, 1)) }))
    .filter((x): x is { r: Reminder; d: Date } => !!x.d && !(x.r.repeat === 'none' && occursOn(x.r, tday)))
    .sort((a, b) => a.d.getTime() - b.d.getTime() || byTime(a.r, b.r))
  const done = reminders.filter((r) => r.repeat === 'none' && r.done && !occursOn(r, tday))
  const pending = todays.filter((r) => !isDoneOn(r, tday)).length + overdue.length

  const rows: Item[] = []
  if (overdue.length) {
    rows.push({ type: 'head', key: 'h-over', title: t('remOverdue'), warn: true })
    overdue.forEach((r) => rows.push({ type: 'task', key: 'o' + r.id, r, day: fromKey(r.date), label: rel(fromKey(r.date)) }))
  }
  rows.push({ type: 'head', key: 'h-today', title: t('remToday') })
  todays.forEach((r) => rows.push({ type: 'task', key: 't' + r.id, r, day: tday }))
  rows.push({ type: 'quick', key: 'quick' })
  if (!reminders.length) rows.push({ type: 'empty', key: 'empty' })
  if (undated.length) {
    rows.push({ type: 'head', key: 'h-none', title: t('dNone') })
    undated.forEach((r) => rows.push({ type: 'task', key: 'n' + r.id, r, day: tday }))
  }
  if (upcoming.length) {
    rows.push({ type: 'head', key: 'h-up', title: t('remUpcoming') })
    upcoming.forEach(({ r, d }) => rows.push({ type: 'task', key: 'u' + r.id, r, day: d, label: rel(d) }))
  }
  if (done.length) {
    rows.push({ type: 'doneToggle', key: 'dt', n: done.length })
    if (showDone) done.forEach((r) => rows.push({ type: 'task', key: 'd' + r.id, r, day: r.date ? fromKey(r.date) : tday, label: r.date ? rel(fromKey(r.date)) : undefined }))
  }

  const render = ({ item }: { item: Item }) => {
    switch (item.type) {
      case 'head': return <Txt w={700} size={13} color={item.warn ? c.warm : c.muted} style={{ marginTop: 16, marginBottom: 8 }}>{item.title}</Txt>
      case 'task': return (
        <TaskRow r={item.r} day={item.day} label={item.label} categories={categories}
          linked={<LinkedItems items={items.filter((i) => i.taskIds?.includes(item.r.id))} logs={progress} cats={categories} />}
          onToggle={() => store.toggleReminder(item.r.id, toKey(item.day))} onEdit={() => open(ReminderSheet, { reminder: item.r })} />
      )
      case 'quick': return (
        <Row style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, paddingStart: 12, paddingEnd: 8 }}>
          <Plus size={18} color={c.muted} />
          <Field value={quick} onChangeText={setQuick} placeholder={t('taskQuickPh')} onSubmitEditing={addQuick} returnKeyType="done" submitBehavior="submit"
            style={{ flex: 1, borderWidth: 0, backgroundColor: 'transparent' }} />
          {quick.trim() ? <Chip on label={t('taskAdd')} onPress={addQuick} /> : <Chip label={t('remMore')} onPress={() => open(ReminderSheet, {})} />}
        </Row>
      )
      case 'empty': return <Txt size={13} color={c.muted} style={{ marginTop: 12, textAlign: 'center' }}>{t('remEmpty')}</Txt>
      case 'doneToggle': return (
        <Tap onPress={() => setShowDone(!showDone)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 18, marginBottom: 8, paddingVertical: 4 }}>
          <Txt w={700} size={13} color={c.muted}>{t('remDone')} ({num(item.n)})</Txt>
          <ChevronDown size={14} color={c.muted} style={{ transform: [{ rotate: showDone ? '180deg' : '0deg' }] }} />
        </Tap>
      )
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlashList data={rows} renderItem={render} keyExtractor={(x) => x.key} getItemType={(x) => x.type} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt w={700} size={30}>{t('remTab')}</Txt>
            {pending > 0 && <View style={{ backgroundColor: c.accentSoft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 }}><Txt w={700} color={c.accentInk}>{num(pending)}</Txt></View>}
          </Row>
        } />
    </View>
  )
}
