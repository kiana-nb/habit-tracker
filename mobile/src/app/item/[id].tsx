import { useState } from 'react'
import { Linking, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { BookOpen, CalendarDays, Flag, TrendingUp, Check, ChevronDown, NotebookPen, ExternalLink, ListTodo, Pencil, Plus, Sparkles, X } from 'lucide-react-native'
import type { ItemStatus, LibItem, Part } from '../../lib/types'
import { fromKey, shortDate } from '../../lib/date'
import { num, t } from '../../lib/i18n'
import { groupWord, hostOf, partDone, progressOf, togglePart } from '../../lib/library'
import { useConfirm } from '../../ui/Confirm'
import { uid, useStore } from '../../lib/store'
import { Badge, Btn, Card, Chip, Field, HabitIcon, Hint, Label, Row, Seg, Tap, Tile, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { Page, PageTabs, Stats } from '../../ui/Page'
import { Swipe } from '../../ui/Swipe'
import { Bar, DueTag, ItemTile, amountText, kindLabel, look, pctText, statusLabel, trackOf, unitLabel } from '../../ui/libui'
import { AddPartsSheet, HabitSheet, ItemSheet, LinkPicker, LogSheet, PartNoteSheet, ReminderSheet } from '../../sheets'

type ItemTab = 'steps' | 'links' | 'notes'

/** One library item: progress, status, and tabs for its steps, linked habits and tasks, and notes with history. */
export default function ItemPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const store = useStore()
  const { c } = useTheme()
  const open = useOpenSheet()
  const item = store.data.items.find((x) => x.id === id)
  const [tab, setTab] = useState<ItemTab | null>(null)
  const [newPart, setNewPart] = useState('')
  const [openParts, setOpenParts] = useState<Record<string, boolean>>({})
  const [ask, confirmSheet] = useConfirm()
  if (!item) return <Page><Hint>{t('libNoMatch')}</Hint></Page>
  const { habits, reminders, progress, categories } = store.data
  const cal = store.data.settings.calendar
  const p = progressOf(item, progress)
  const lk = look(item, categories)
  const logs = progress.filter((l) => l.itemId === item.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)
  const track = trackOf(item)
  const cur: ItemTab = tab ?? (track === 'steps' ? 'steps' : 'links')
  const tabs: ItemTab[] = track === 'steps' ? ['steps', 'links', 'notes'] : ['links', 'notes']
  const set = (patch: Partial<LibItem>) => store.upsertItem({ id: item.id, title: item.title, ...patch })
  const linkedHabits = habits.filter((h) => item.habitIds?.includes(h.id))
  const linkedTasks = reminders.filter((r) => item.taskIds?.includes(r.id))
  const cat = categories.find((x) => x.id === item.categoryId)

  const addPart = () => {
    const title = newPart.trim()
    if (!title) return
    store.setParts(item.id, [...(item.parts ?? []), { id: uid(), title }])
    setNewPart('')
  }
  const grouped = !!item.parts?.some((x) => x.children)
  // A series is always laid out in seasons; other items get groups once they have one.
  const groupable = grouped || item.kind === 'series'
  const stepWord = unitLabel(item.unit) || t('libParts')
  const removePart = (pid: string) => {
    const strip = (list: Part[]): Part[] => list.filter((x) => x.id !== pid).map((x) => (x.children ? { ...x, children: strip(x.children) } : x))
    store.setParts(item.id, strip(item.parts ?? []))
  }
  const Step = ({ x, nested }: { x: Part; nested?: boolean }) => {
    const kids = x.children ?? []
    const isGroup = !!x.children
    const firstOpen = !nested && (item.parts ?? []).find((y) => !partDone(y))?.id === x.id
    const isOpen = openParts[x.id] ?? firstOpen
    const d = partDone(x)
    return (
      <View style={{ marginStart: nested ? 26 : 0 }}>
        <Row>
          <Tap onPress={() => {
            haptic('tap')
            // An empty group has nothing to tick yet: it opens so episodes can be added.
            if (isGroup && !kids.length) return setOpenParts({ ...openParts, [x.id]: !isOpen })
            store.setParts(item.id, togglePart(item.parts!, x.id))
            // Finishing a step offers to write down what it taught.
            if (!d && !isGroup && !x.note) open(PartNoteSheet, { itemId: item.id, partId: x.id })
          }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 }}>
            <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: d ? lk.color : c.surface2 }}>{d && <Check size={14} strokeWidth={3} color="#fff" />}</View>
            <View style={{ flex: 1 }}>
              <Txt style={{ opacity: d ? 0.55 : 1 }}>{x.title}</Txt>
              {!!x.note && <Txt size={12.5} color={c.muted}>{x.note}</Txt>}
            </View>
            {isGroup && <Txt size={12} color={c.muted}>{num(kids.filter(partDone).length)}/{num(kids.length)}</Txt>}
          </Tap>
          {isGroup
            ? <Tap onPress={() => setOpenParts({ ...openParts, [x.id]: !isOpen })} style={{ padding: 8 }}><ChevronDown size={16} color={c.muted} style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} /></Tap>
            : <Tap onPress={() => open(PartNoteSheet, { itemId: item.id, partId: x.id })} style={{ padding: 8 }}><NotebookPen size={15} color={x.note ? c.accentInk : c.faint} /></Tap>}
          <Tap onPress={() => (isGroup && kids.length ? ask({ title: x.title, message: t('swipeWarn'), onConfirm: () => removePart(x.id) }) : removePart(x.id))} style={{ padding: 8 }}><X size={14} color={c.faint} /></Tap>
        </Row>
        {isGroup && isOpen && (
          <View>
            {kids.map((k) => <Step key={k.id} x={k} nested />)}
            <View style={{ marginStart: 26, alignItems: 'flex-start', marginVertical: 4 }}>
              <Chip label={t('libAddSteps')} icon={<Plus size={13} color={c.muted} />} onPress={() => open(AddPartsSheet, { itemId: item.id, groupId: x.id })} />
            </View>
          </View>
        )}
      </View>
    )
  }

  return (
    <Page footer={item.status === 'done' || track === 'steps' ? undefined : track === 'amount'
      ? <Btn label={t('libLog')} onPress={() => open(LogSheet, { itemId: item.id })} />
      // Without a unit there is nothing to log yet, so the same spot offers to choose one.
      : <Btn kind="soft" label={t('libSetProgress')} onPress={() => open(ItemSheet, { item })} />} actions={<Tap onPress={() => open(ItemSheet, { item })} style={{ padding: 9, borderRadius: 20, overflow: 'hidden' }}><Pencil size={18} color={c.ink} /></Tap>}>
      <Row gap={14} style={{ marginTop: 8 }}>
        <Tap onPress={() => open(ItemSheet, { item })}><ItemTile item={item} cats={categories} size={68} /></Tap>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt w={700} size={22}>{item.title}</Txt>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            <Txt size={12.5} color={c.muted}>{kindLabel(item.kind)}</Txt>
            {item.status === 'someday' && item.dueDate && <DueTag date={item.dueDate} />}
            {cat && <Row gap={4}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: cat.color }} /><Txt size={12.5} color={c.muted}>{cat.name}</Txt></Row>}
            {item.url && <Tap onPress={() => Linking.openURL(item.url!)}><Row gap={4}><ExternalLink size={12} color={c.accentInk} /><Txt size={12.5} color={c.accentInk}>{hostOf(item.url)}</Txt></Row></Tap>}
          </Row>
        </View>
      </Row>

      {track !== 'none' && (
        <>
          <Stats items={[
            { icon: BookOpen, color: lk.color, value: num(p.done), label: stepWord },
            // Without a total there is nothing to be left or a percentage of, so the history is shown instead.
            ...(p.total
              ? [{ icon: Flag, color: c.warm, value: num(Math.max(0, p.total - p.done)), label: t('leftStat') }, { icon: TrendingUp, color: c.accent, value: pctText(p.pct ?? 0), label: t('doneStat') }]
              : [{ icon: CalendarDays, color: c.accent, value: num(new Set(logs.map((l) => l.date)).size), label: t('daysStat') }]),
          ]} />
          {p.pct !== null && <Bar pct={p.pct} color={lk.color} thick />}
        </>
      )}
      <View style={{ marginTop: 16 }}>
        <Seg value={item.status} onChange={(s: ItemStatus) => set({ status: s, doneAt: s === 'done' ? Date.now() : undefined })}
          options={(['someday', 'doing', 'done'] as ItemStatus[]).map((s) => ({ v: s, label: statusLabel(s) }))} />
      </View>

      <PageTabs value={cur} onChange={setTab} color={lk.color} tabs={[
        ...(track === 'steps' ? [{ v: 'steps' as ItemTab, label: stepWord }] : []),
        { v: 'links', label: t('libLinked'), n: linkedHabits.length + linkedTasks.length },
        { v: 'notes', label: t('libNotesTab'), n: logs.length },
      ]} />

      <Swipe page={tabs.indexOf(cur)} min={0} max={tabs.length - 1} onPage={(i) => setTab(tabs[i])} render={(i) => { const cur = tabs[i]; return (
      <View style={{ minHeight: 320 }}>
      {cur === 'steps' && (
        <View>
          {(item.parts ?? []).map((x) => <Step key={x.id} x={x} />)}
          {groupable && (
            <View style={{ alignItems: 'flex-start', marginTop: 8 }}>
              <Chip label={t('libAddGroup', { what: groupWord(item) })} icon={<Plus size={13} color={c.muted} />} onPress={() => open(AddPartsSheet, { itemId: item.id, groups: true })} />
            </View>
          )}
          {!grouped && (
            <Row style={{ marginTop: 8 }}>
              <Field value={newPart} onChangeText={setNewPart} placeholder={t('libPartPh')} onSubmitEditing={addPart} style={{ flex: 1, backgroundColor: c.card }} />
              {!!newPart.trim() && <Chip on label={t('add')} onPress={addPart} />}
            </Row>
          )}
          {confirmSheet}
        </View>
      )}

      {cur === 'links' && (
        <View style={{ gap: 8 }}>
          {!linkedHabits.length && !linkedTasks.length && <Hint>{t('libLinkedHint')}</Hint>}
          {linkedHabits.map((h) => (
            <Card key={h.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Tap onPress={() => router.push(`/habit/${h.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
                <Badge habit={h} size={38} />
                <View style={{ flex: 1 }}><Txt w={600} numberOfLines={1}>{h.name}</Txt><Txt size={12} color={c.muted}>{t('libSubHabit')}</Txt></View>
              </Tap>
              <Tap onPress={() => store.toggleLink(item.id, 'habit', h.id, false)} style={{ padding: 12 }}><X size={15} color={c.faint} /></Tap>
            </Card>
          ))}
          {linkedTasks.map((r) => (
            <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', opacity: r.repeat === 'none' && r.done ? 0.6 : 1 }}>
              <Tap onPress={() => open(ReminderSheet, { reminder: r })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
                <Tile color={c.accent} size={38} icon={r.icon ? <HabitIcon icon={r.icon} size={17} /> : <ListTodo size={17} color={c.accentInk} />} />
                <View style={{ flex: 1 }}><Txt w={600} numberOfLines={1}>{r.title}</Txt><Txt size={12} color={c.muted}>{t('libSubTask')}{r.repeat === 'none' && r.date ? ' · ' + shortDate(fromKey(r.date), cal) : ''}</Txt></View>
              </Tap>
              <Tap onPress={() => store.toggleLink(item.id, 'task', r.id, false)} style={{ padding: 12 }}><X size={15} color={c.faint} /></Tap>
            </Card>
          ))}
          <Row gap={7} style={{ flexWrap: 'wrap', marginTop: 4 }}>
            <Chip label={t('libNewHabit')} icon={<Sparkles size={14} color={c.muted} />} onPress={() => open(HabitSheet, { forItem: item.id, categoryId: item.categoryId, preset: { name: item.title, icon: lk.icon } })} />
            <Chip label={t('libNewTask')} icon={<ListTodo size={14} color={c.muted} />} onPress={() => open(ReminderSheet, { forItem: item.id, categoryId: item.categoryId, presetTitle: item.title + ': ' })} />
            <Chip label={t('libLinkPick')} icon={<Plus size={14} color={c.muted} />} onPress={() => open(LinkPicker, { itemId: item.id })} />
          </Row>
        </View>
      )}

      {cur === 'notes' && (
        <View>
          <Field multiline value={item.note ?? ''} onChangeText={(v) => set({ note: v })} placeholder={t('libNotesPh')} style={{ minHeight: 100, backgroundColor: c.card }} />
          {logs.length > 0 && (
            <>
              <Label>{t('libHistory')}</Label>
              {logs.map((l) => (
                <Row key={l.id} style={{ paddingVertical: 8, borderBottomWidth: 0.5, borderColor: c.line }}>
                  <Txt size={12.5} color={c.muted} style={{ width: 110 }}>{shortDate(fromKey(l.date), cal)}</Txt>
                  <View style={{ flex: 1 }}>
                    <Txt w={600}>{l.amount > 0 ? '+' : ''}{num(l.amount)} {unitLabel(item.unit)}</Txt>
                    {!!l.note && <Txt size={12.5} color={c.muted}>{l.note}</Txt>}
                  </View>
                  <Tap onPress={() => store.deleteLog(l.id)} style={{ padding: 8 }}><X size={14} color={c.faint} /></Tap>
                </Row>
              ))}
            </>
          )}
        </View>
      )}
      </View>
      ) }} />
    </Page>
  )
}
