import { useState } from 'react'
import { Linking, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Check, ChevronDown, NotebookPen, ExternalLink, ListTodo, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react-native'
import type { ItemStatus, LibItem, Part } from '../../lib/types'
import { fromKey, shortDate } from '../../lib/date'
import { num, t } from '../../lib/i18n'
import { hostOf, partDone, progressOf, togglePart } from '../../lib/library'
import { uid, useStore } from '../../lib/store'
import { Badge, Card, Chip, Field, HabitIcon, Hint, Label, Row, Seg, Tap, Tile, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { Page, PageTabs } from '../../ui/Page'
import { Bar, DueTag, ItemTile, amountText, kindLabel, look, pctText, statusLabel, trackOf, unitLabel } from '../../ui/libui'
import { HabitSheet, ItemSheet, LinkPicker, LogSheet, PartNoteSheet, ReminderSheet } from '../../sheets'

type ItemTab = 'steps' | 'links' | 'notes'

/** One library item: progress, status, and tabs for its steps, linked habits and tasks, and notes with history. */
export default function ItemPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const store = useStore()
  const { c } = useTheme()
  const open = useOpenSheet()
  const item = store.data.items.find((x) => x.id === id)
  const [tab, setTab] = useState<ItemTab | null>(null)
  const [confirmDel, setConfirmDel] = useState(false)
  const [newPart, setNewPart] = useState('')
  const [openParts, setOpenParts] = useState<Record<string, boolean>>({})
  if (!item) return <Page><Hint>{t('libNoMatch')}</Hint></Page>
  const { habits, reminders, progress, categories } = store.data
  const cal = store.data.settings.calendar
  const p = progressOf(item, progress)
  const lk = look(item, categories)
  const logs = progress.filter((l) => l.itemId === item.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)
  const track = trackOf(item)
  const cur: ItemTab = tab ?? (track === 'steps' ? 'steps' : 'links')
  const set = (patch: Partial<LibItem>) => store.upsertItem({ id: item.id, title: item.title, ...patch })
  const linkedHabits = habits.filter((h) => item.habitIds?.includes(h.id))
  const linkedTasks = reminders.filter((r) => item.taskIds?.includes(r.id))
  const cat = categories.find((x) => x.id === item.categoryId)

  const addPart = (parentId?: string) => {
    const parts = item.parts ?? []
    const title = parentId ? t('libEpisode', { n: (parts.find((x) => x.id === parentId)?.children?.length ?? 0) + 1 }) : newPart.trim()
    if (!title) return
    const part: Part = { id: uid(), title }
    store.setParts(item.id, parentId ? parts.map((x) => (x.id === parentId ? { ...x, children: [...(x.children ?? []), part] } : x)) : [...parts, part])
    if (!parentId) setNewPart('')
  }
  const removePart = (pid: string) => {
    const strip = (list: Part[]): Part[] => list.filter((x) => x.id !== pid).map((x) => (x.children ? { ...x, children: strip(x.children) } : x))
    store.setParts(item.id, strip(item.parts ?? []))
  }
  const Step = ({ x, nested }: { x: Part; nested?: boolean }) => {
    const kids = x.children ?? []
    const firstOpen = !nested && (item.parts ?? []).find((y) => !partDone(y))?.id === x.id
    const isOpen = openParts[x.id] ?? firstOpen
    const d = partDone(x)
    return (
      <View style={{ marginStart: nested ? 26 : 0 }}>
        <Row>
          <Tap onPress={() => {
            haptic('tap')
            store.setParts(item.id, togglePart(item.parts!, x.id))
            // Finishing a step offers to write down what it taught.
            if (!d && !kids.length && !x.note) open(PartNoteSheet, { itemId: item.id, partId: x.id })
          }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 }}>
            <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: d ? lk.color : c.surface2 }}>{d && <Check size={14} strokeWidth={3} color="#fff" />}</View>
            <View style={{ flex: 1 }}>
              <Txt style={{ opacity: d ? 0.55 : 1 }}>{x.title}</Txt>
              {!!x.note && <Txt size={12.5} color={c.muted}>{x.note}</Txt>}
            </View>
            {kids.length > 0 && <Txt size={12} color={c.muted}>{num(kids.filter(partDone).length)}/{num(kids.length)}</Txt>}
          </Tap>
          {kids.length > 0
            ? <Tap onPress={() => setOpenParts({ ...openParts, [x.id]: !isOpen })} style={{ padding: 8 }}><ChevronDown size={16} color={c.muted} style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} /></Tap>
            : <Tap onPress={() => open(PartNoteSheet, { itemId: item.id, partId: x.id })} style={{ padding: 8 }}><NotebookPen size={15} color={x.note ? c.accentInk : c.faint} /></Tap>}
          {!kids.length && <Tap onPress={() => removePart(x.id)} style={{ padding: 8 }}><X size={14} color={c.faint} /></Tap>}
        </Row>
        {kids.length > 0 && isOpen && (
          <View>
            {kids.map((k) => <Step key={k.id} x={k} nested />)}
            <View style={{ marginStart: 26, alignItems: 'flex-start', marginVertical: 4 }}>
              <Chip label={t('libEpisode', { n: kids.length + 1 })} icon={<Plus size={13} color={c.muted} />} onPress={() => addPart(x.id)} />
            </View>
          </View>
        )}
      </View>
    )
  }

  const actions = (
    <Row gap={2}>
      <Tap onPress={() => open(ItemSheet, { item })} style={{ padding: 9, borderRadius: 20, overflow: 'hidden' }}><Pencil size={18} color={c.ink} /></Tap>
      {confirmDel
        ? <Tap onPress={() => { store.deleteItem(item.id); router.back() }} style={{ padding: 8, borderRadius: 10, backgroundColor: c.dangerSoft, overflow: 'hidden' }}><Txt w={600} color={c.danger}>{t('deleteSure')}</Txt></Tap>
        : <Tap onPress={() => setConfirmDel(true)} style={{ padding: 9, borderRadius: 20, overflow: 'hidden' }}><Trash2 size={18} color={c.muted} /></Tap>}
    </Row>
  )

  return (
    <Page backLabel={t('libTab')} actions={actions}>
      <Row gap={14} style={{ marginTop: 8 }}>
        <Tap onPress={() => open(ItemSheet, { item })}><ItemTile item={item} cats={categories} size={64} /></Tap>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt w={700} size={21}>{item.title}</Txt>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            <Txt size={12.5} color={c.muted}>{kindLabel(item.kind)}</Txt>
            {item.status === 'someday' && item.dueDate && <DueTag date={item.dueDate} />}
            {cat && <Row gap={4}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: cat.color }} /><Txt size={12.5} color={c.muted}>{cat.name}</Txt></Row>}
            {item.url && <Tap onPress={() => Linking.openURL(item.url!)}><Row gap={4}><ExternalLink size={12} color={c.accentInk} /><Txt size={12.5} color={c.accentInk}>{hostOf(item.url)}</Txt></Row></Tap>}
          </Row>
        </View>
      </Row>

      <Card style={{ marginTop: 16, padding: 14 }}>
        {track !== 'none' && (
          <Row>
            <Txt w={700} size={24}>{p.pct !== null ? pctText(p.pct) : num(p.done)}</Txt>
            <Txt size={13} color={c.muted} style={{ flex: 1 }}>{amountText(item, p) || t('libNoTotal')}</Txt>
            {item.status !== 'done' && <Chip on label={t('libLog')} icon={<Plus size={14} color={c.accentInk} />} onPress={() => open(LogSheet, { itemId: item.id })} />}
          </Row>
        )}
        {track !== 'none' && p.pct !== null && <Bar pct={p.pct} color={lk.color} thick />}
        <View style={{ marginTop: track !== 'none' ? 12 : 0 }}>
          <Seg value={item.status} onChange={(s: ItemStatus) => set({ status: s, doneAt: s === 'done' ? Date.now() : undefined })}
            options={(['someday', 'doing', 'done'] as ItemStatus[]).map((s) => ({ v: s, label: statusLabel(s) }))} />
        </View>
      </Card>

      <PageTabs value={cur} onChange={setTab} color={lk.color} tabs={[
        ...(track === 'steps' ? [{ v: 'steps' as ItemTab, label: t('libParts') }] : []),
        { v: 'links', label: t('libLinked'), n: linkedHabits.length + linkedTasks.length },
        { v: 'notes', label: t('libNotesTab'), n: logs.length },
      ]} />

      {cur === 'steps' && (
        <View>
          {(item.parts ?? []).map((x) => <Step key={x.id} x={x} />)}
          <Row style={{ marginTop: 8 }}>
            <Field value={newPart} onChangeText={setNewPart} placeholder={t('libPartPh')} onSubmitEditing={() => addPart()} style={{ flex: 1, backgroundColor: c.card }} />
            {!!newPart.trim() && <Chip on label={t('add')} onPress={() => addPart()} />}
          </Row>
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
    </Page>
  )
}
