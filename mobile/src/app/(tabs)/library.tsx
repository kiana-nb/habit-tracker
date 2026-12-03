import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Check, Play, Plus, Search, X } from 'lucide-react-native'
import type { ItemKind, LibItem } from '../../lib/types'
import { num, t } from '../../lib/i18n'
import { KINDS, hostOf, progressOf } from '../../lib/library'
import { useStore } from '../../lib/store'
import { Chip, FadeText, Field, HabitIcon, Row, Seg, Tap, Txt } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { useOpenSheet } from '../../ui/Sheet'
import { Bar, DueTag, ItemTile, KIND_COLOR, KIND_SPRITE, amountText, kindLabel, look, pctText, trackOf } from '../../ui/libui'
import { SwipeRow } from '../../ui/SwipeRow'
import { ItemSheet, LogSheet } from '../../sheets'

type Row_ = { type: 'head'; key: string; title: string; n: number } | { type: 'doing' | 'item'; key: string; item: LibItem } | { type: 'seg'; key: string } | { type: 'empty'; key: string; text: string }

export default function Library() {
  const store = useStore()
  const { items, progress, categories } = store.data
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const open = useOpenSheet()
  const [kind, setKind] = useState<ItemKind | null>(null)
  const [list, setList] = useState<'someday' | 'done'>('someday')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const shown = items.filter((i) => (!kind || i.kind === kind) && (!query || i.title.toLowerCase().includes(query)))
  const byNew = (a: LibItem, b: LibItem) => b.createdAt - a.createdAt
  const doing = shown.filter((i) => i.status === 'doing').sort(byNew)
  const byDue = (a: LibItem, b: LibItem) => (a.dueDate && b.dueDate ? a.dueDate.localeCompare(b.dueDate) : a.dueDate ? -1 : b.dueDate ? 1 : byNew(a, b))
  const someday = shown.filter((i) => i.status === 'someday').sort(byDue)
  const done = shown.filter((i) => i.status === 'done').sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
  const usedKinds = KINDS.filter((k) => items.some((i) => i.kind === k))
  const rest = list === 'someday' ? someday : done
  const goItem = (id: string) => router.push(`/item/${id}`)

  if (!items.length) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 28, paddingHorizontal: 16 }}>
        <Txt w={700} size={30}>{t('libTab')}</Txt>
        <Tap onPress={() => open(ItemSheet, {})} style={{ marginTop: 30, alignItems: 'center', gap: 12, padding: 26, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2 }}>
          <Row gap={8}>{(['book', 'course', 'series', 'trip'] as ItemKind[]).map((k) => <ItemTile key={k} item={{ kind: k }} cats={[]} size={48} />)}</Row>
          <Txt w={700} size={17}>{t('libEmptyTitle')}</Txt>
          <Txt color={c.muted} style={{ textAlign: 'center' }}>{t('libEmpty')}</Txt>
          <Chip on label={t('libAdd')} icon={<Plus size={14} color={c.accentInk} />} onPress={() => open(ItemSheet, {})} />
        </Tap>
      </View>
    )
  }

  const rows: Row_[] = []
  if (doing.length) { rows.push({ type: 'head', key: 'hd', title: t('libDoing'), n: doing.length }); doing.forEach((i) => rows.push({ type: 'doing', key: 'd' + i.id, item: i })) }
  rows.push({ type: 'seg', key: 'seg' })
  if (rest.length) rest.forEach((i) => rows.push({ type: 'item', key: 'i' + i.id, item: i }))
  else rows.push({ type: 'empty', key: 'empty', text: query || kind ? t('libNoMatch') : list === 'someday' ? t('libSomedayEmpty') : t('libDoneEmpty') })

  const card = { flexDirection: 'row' as const, alignItems: 'center' as const, backgroundColor: c.card, borderRadius: 16, borderWidth: 0.5, borderColor: c.line, marginBottom: 8, overflow: 'hidden' as const }
  const render = ({ item: r }: { item: Row_ }) => {
    if (r.type === 'head') return <Txt w={700} size={13} color={c.muted} style={{ marginTop: 14, marginBottom: 8 }}>{r.title}  {num(r.n)}</Txt>
    if (r.type === 'empty') return <Txt color={c.muted} style={{ textAlign: 'center', padding: 16 }}>{r.text}</Txt>
    if (r.type === 'seg') return (
      <View style={{ marginTop: 16, marginBottom: 10 }}>
        <Seg value={list} onChange={setList} options={[{ v: 'someday', label: `${t('libSomeday')}  ${num(someday.length)}` }, { v: 'done', label: `${t('libDone')}  ${num(done.length)}` }]} />
      </View>
    )
    const item = r.item
    const p = progressOf(item, progress)
    const lk = look(item, categories)
    const swipe = (row: React.ReactNode) => (
      <SwipeRow key={item.id} name={item.title} onEdit={() => open(ItemSheet, { item })} onDelete={() => store.deleteItem(item.id)}>{row}</SwipeRow>
    )
    if (r.type === 'doing') return swipe(
      <View style={card}>
        <Tap onPress={() => goItem(item.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10 }}>
          <ItemTile item={item} cats={categories} />
          <View style={{ flex: 1 }}>
            <FadeText bg={c.card} w={600}>{item.title}</FadeText>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt size={12.5} color={c.muted}>{amountText(item, p) || kindLabel(item.kind)}</Txt>
              {p.pct !== null && <Txt size={12.5} w={700} color={lk.color}>{pctText(p.pct)}</Txt>}
            </Row>
            {p.pct !== null && <Bar pct={p.pct} color={lk.color} />}
          </View>
        </Tap>
        {trackOf(item) !== 'none' && <Tap onPress={() => open(LogSheet, { itemId: item.id })} style={{ padding: 14 }}><Plus size={20} color={c.accentInk} /></Tap>}
      </View>
    )
    const sub = amountText(item, p) || hostOf(item.url)
    return swipe(
      <View style={[card, { opacity: item.status === 'done' ? 0.75 : 1 }]}>
        <Tap onPress={() => goItem(item.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10 }}>
          <ItemTile item={item} cats={categories} />
          <View style={{ flex: 1 }}>
            <FadeText bg={c.card} w={600}>{item.title}</FadeText>
            <FadeText bg={c.card} size={12.5} color={c.muted}>{kindLabel(item.kind)}{sub ? ` · ${sub}` : ''}</FadeText>
            {item.status === 'someday' && item.dueDate && <DueTag date={item.dueDate} />}
          </View>
        </Tap>
        {item.status === 'someday' && <Chip label={t('libStart')} icon={<Play size={12} color={c.muted} />} style={{ marginEnd: 10 }} onPress={() => store.upsertItem({ id: item.id, title: item.title, status: 'doing' })} />}
        {item.status === 'done' && <View style={{ paddingHorizontal: 14 }}><Check size={17} strokeWidth={3} color={c.accent} /></View>}
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlashList data={rows} renderItem={render} keyExtractor={(x) => x.key} getItemType={(x) => x.type} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View>
            <Txt w={700} size={30}>{t('libTab')}</Txt>
            <Row style={{ marginTop: 10, backgroundColor: c.surface2, borderRadius: 12, paddingHorizontal: 10 }}>
              <Search size={16} color={c.muted} />
              <Field value={q} onChangeText={setQ} placeholder={t('libSearch')} style={{ flex: 1, borderWidth: 0, backgroundColor: 'transparent', paddingVertical: 8 }} />
              {!!q && <Tap onPress={() => setQ('')} style={{ padding: 4 }}><X size={15} color={c.muted} /></Tap>}
            </Row>
            {usedKinds.length > 1 && (
              <View style={{ marginTop: 10 }}>
                <Row gap={7} style={{ flexWrap: 'wrap' }}>
                  <Chip label={t('libFilterAll')} on={!kind} onPress={() => setKind(null)} />
                  {usedKinds.map((k) => <Chip key={k} label={kindLabel(k)} on={kind === k} color={KIND_COLOR[k]} onPress={() => setKind(kind === k ? null : k)} icon={<HabitIcon icon={KIND_SPRITE[k]} size={11} />} />)}
                </Row>
              </View>
            )}
          </View>
        } />
    </View>
  )
}
