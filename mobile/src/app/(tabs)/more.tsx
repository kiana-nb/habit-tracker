import { useState, type ReactNode } from 'react'
import { Image, ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Pencil, Plus, Settings2 } from 'lucide-react-native'
import type { ItemStatus, LibItem } from '../../lib/types'
import { fromKey, isParked, resume, scheduleLabel, shortDate, today } from '../../lib/date'
import { num, t, type TKey } from '../../lib/i18n'
import { progressOf, typeIds } from '../../lib/library'
import { spriteId } from '../../lib/icons'
import { sortHabits, stats, useStore } from '../../lib/store'
import { Card, Chip, HabitIcon, Row, Tap, Tile, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { PageTabs } from '../../ui/Page'
import { Swipe } from '../../ui/Swipe'
import { useOpenSheet } from '../../ui/Sheet'
import { JournalList } from '../../ui/JournalList'
import { plain } from '../../lib/richtext'
import { ProgressCard } from '../../ui/ProgressCard'
import { Bar, ItemTile, TypeTag, progressLabel, amountText, kindLabel, look, pctText, spriteOf, colorOf } from '../../ui/libui'
import { CoverImage } from '../../ui/Cover'
import { Avatar, isPhoto } from '../../ui/Avatar'
import { useConfirm, useMenu } from '../../ui/Confirm'
import { SwipeRow } from '../../ui/SwipeRow'
import { HabitSheet, ItemSheet, ProfileSheet, TypesSheet } from '../../sheets'

type Tab = 'wall' | 'later' | 'record' | 'journal'
/** The personal page: who you are, a wall of what you are into, the wish list and the record. */
export default function Me() {
  const store = useStore()
  const { data } = store
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const open = useOpenSheet()
  const { width } = useWindowDimensions()
  const [tab, setTab] = useState<Tab>('wall')
  const [filter, setFilter] = useState<string | null>(null)
  const ORDER: Tab[] = ['wall', 'later', 'record', 'journal']
  const profile = data.settings.profile ?? {}
  const cal = data.settings.calendar

  const kind = filter && typeIds().includes(filter) ? filter : null
  const items = data.items.filter((i) => !kind || i.kind === kind)
  const doing = items.filter((i) => i.status === 'doing')
  const wishes = items.filter((i) => i.status === 'someday')
  const done = items.filter((i) => i.status === 'done')
  const parked = data.habits.filter(isParked)
  const streaks = data.habits.map((h) => ({ h, ...stats(h, data.checkIns[h.id]) }))
  const streak = Math.max(0, ...streaks.map((s) => s.current))
  const pinnedNotes = Object.entries(data.journal).filter(([, e]) => e.pinned && e.text.trim()).sort(([x], [y]) => y.localeCompare(x))
  const learned = data.items.flatMap((i) => {
    const walk = (list: NonNullable<LibItem['parts']>): { id: string; note: string; from: string }[] =>
      list.flatMap((p) => [...(p.note ? [{ id: p.id, note: p.note, from: `${i.title} · ${p.title}` }] : []), ...walk(p.children ?? [])])
    return walk(i.parts ?? [])
  })
  const openItem = (id: string) => router.push(`/item/${id}`)

  const [ask, confirmSheet] = useConfirm()
  const [menu, menuSheet] = useMenu()
  const itemMenu = (it: LibItem) => {
    haptic('select')
    menu({ title: it.title, actions: [
      { label: t('edit'), onPress: () => open(ItemSheet, { item: it }) },
      { label: t('reorderTitle'), onPress: () => router.push(`/reorder?of=${it.status}` as never) },
      { label: t('swipeDelete'), danger: true, onPress: () => ask({ title: it.title, message: t('swipeWarn'), onConfirm: () => store.deleteItem(it.id) }) },
    ] })
  }
  const picture = (it: LibItem, height: number, tag?: string) => {
    const l = look(it, data.categories)
    const pr = progressOf(it, data.progress)
    const photo = l.icon.startsWith('p:') ? l.icon.slice(2) : undefined
    // The tall wall tiles have room for a bar; the small grid does not.
    const roomy = height >= 150
    const amount = amountText(it, pr)
    const sub = [pr.pct !== null && pr.total ? pctText(pr.pct) : '', amount].filter(Boolean).join(' · ')
    return (
      <Tap key={it.id} onPress={() => openItem(it.id)} onLongPress={() => itemMenu(it)} delayLongPress={350} style={{ height, borderRadius: 14, overflow: 'hidden', backgroundColor: c.card, borderWidth: 0.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', gap: roomy ? 5 : 3, padding: 8 }}>
        {photo
          ? <Image source={{ uri: photo }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} resizeMode="cover" />
          : (
            <>
              <Tile color={l.color} size={roomy ? 56 : 36} icon={<HabitIcon icon={l.icon} size={roomy ? 32 : 20} color={l.color} />} />
              <Txt size={13} w={600} numberOfLines={roomy ? 2 : 1} style={{ textAlign: 'center' }}>{it.title}</Txt>
              <TypeTag label={tag ?? kindLabel(it.kind)} color={l.color} />
              {!!sub && <Txt size={11.5} color={c.muted} numberOfLines={1}>{sub}</Txt>}
              {roomy && pr.pct !== null && it.status !== 'done' && <View style={{ alignSelf: 'stretch', paddingHorizontal: 6 }}><Bar pct={pr.pct} color={l.color} /></View>}
            </>
          )}
        {!!photo && (
          <View style={{ position: 'absolute', bottom: 6, start: 6, maxWidth: '90%', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: c.card + 'd9' }}>
            <Txt size={10.5} numberOfLines={1}>{it.title}</Txt>
            <Txt size={10} color={c.muted} numberOfLines={1}>{[kindLabel(it.kind), sub].filter(Boolean).join(' · ')}</Txt>
          </View>
        )}
      </Tap>
    )
  }
  const words = (key: string, text: string, from: string, onPress?: () => void) => (
    <Tap key={key} onPress={onPress} style={{ borderRadius: 14, backgroundColor: c.card, padding: 14, gap: 6 }}>
      <Txt size={13.5} numberOfLines={5} style={{ textAlign: 'center' }}>{text}</Txt>
      <Txt size={10.5} color={c.muted} style={{ textAlign: 'center' }}>{from}</Txt>
    </Tap>
  )
  const badge = (key: string, icon: string, label: string) => (
    <View key={key} style={{ borderRadius: 14, backgroundColor: c.accentSoft, paddingVertical: 18, alignItems: 'center', gap: 8 }}>
      <HabitIcon icon={spriteId(icon)} size={44} />
      <Txt size={12.5} w={600} style={{ textAlign: 'center' }}>{label}</Txt>
    </View>
  )

  // The wall alternates tile heights across two columns, like a mood board.
  const wall: ReactNode[] = [
    ...doing.map((i, n) => picture(i, n % 2 ? 176 : 196)),
    ...pinnedNotes.map(([k, e]) => words(k, plain(e.text).trim(), shortDate(fromKey(k), cal), () => router.push(`/journal/${k}`))),
    ...(streak >= 7 ? [badge('streak', 'run', t('badgeStreak', { n: streak }))] : []),
    ...(done.length ? [badge('done', 'book', t('badgeDone', { n: done.length }))] : []),
  ]
  const add = (status: ItemStatus) => open(ItemSheet, { preset: { kind: kind ?? undefined, status } })
  const addTile = (height: number, status: ItemStatus) => (
    <Tap key="add" accessibilityLabel={t('libAdd')} onPress={() => add(status)} style={{ height, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.line2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Plus size={24} color={c.muted} />
    </Tap>
  )
  const emptyAdd = (text: string, status: ItemStatus) => (
    <Tap onPress={() => add(status)} style={{ margin: 16, alignItems: 'center', gap: 12, padding: 24, borderRadius: 20, backgroundColor: c.card, overflow: 'hidden' }}>
      <Row gap={8}>{(kind ? [kind] : ['book', 'course', 'series', 'trip']).map((k) => <ItemTile key={k} item={{ kind: k }} cats={[]} size={48} />)}</Row>
      <Txt color={c.muted} style={{ textAlign: 'center' }}>{text}</Txt>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><Plus size={24} color={c.onAccent} /></View>
    </Tap>
  )
  // Three tiles a row, with the same 6pt gutter as the wall.
  const cell = Math.floor((width - 24) / 3)
  const count = (n: number, label: TKey) => (
    <View style={{ alignItems: 'center', minWidth: 60 }}>
      <Txt w={700} size={18}>{num(n)}</Txt>
      <Txt size={12} color={c.muted}>{t(label)}</Txt>
    </View>
  )
  const round = (children: ReactNode, onPress: () => void, label: string) => (
    <Tap accessibilityLabel={label} onPress={onPress} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card + 'd9' }}>{children}</Tap>
  )

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      {confirmSheet}
      {menuSheet}
      <View style={{ height: 150 + insets.top }}>
        <CoverImage value={profile.cover} />
        <Row gap={8} style={{ position: 'absolute', top: insets.top + 10, end: 14 }}>
          {round(<Pencil size={17} color={c.ink} />, () => open(ProfileSheet, {}), t('editProfile'))}
          {round(<Settings2 size={18} color={c.ink} />, () => router.push('/settings' as never), t('settings'))}
        </Row>
      </View>

      <View style={{ alignItems: 'center', marginTop: -46, paddingHorizontal: 20, gap: 4 }}>
        <Tap onPress={() => open(ProfileSheet, {})} // Only a photo gets the round frame; an icon stands on its own.
          style={[{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }, isPhoto(profile.avatar) && { borderRadius: 46, borderWidth: 4, borderColor: c.bg, overflow: 'hidden' }]}>
          <Avatar value={profile.avatar} size={84} icon={84} />
        </Tap>
        <Txt w={700} size={21}>{profile.name || t('meTab')}</Txt>
        {!!profile.bio && <Txt size={13.5} color={c.ink2} style={{ textAlign: 'center' }}>{profile.bio}</Txt>}
        <Row gap={24} style={{ marginTop: 8 }}>
          {count(streak, 'streak')}
          {count(done.length, 'libDone')}
          {count(wishes.length, 'wishes')}
        </Row>
      </View>

      {/* The same shortcut bar as Today's categories: all, each type, then managing them. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 16 }}>
        <Chip label={t('all')} on={!kind} onPress={() => setFilter(null)} />
        {typeIds().map((k) => <Chip key={k} label={kindLabel(k)} on={kind === k} icon={<HabitIcon icon={spriteOf(k)} size={13} color={colorOf(k)} />} onPress={() => { haptic('select'); setFilter(kind === k ? null : k) }} />)}
        <Chip icon={<Settings2 size={15} color={c.muted} />} onPress={() => open(TypesSheet, {})} />
      </ScrollView>

      <PageTabs value={tab} onChange={setTab} tabs={[{ v: 'wall', label: t('wall') }, { v: 'later', label: t('sSomeday'), n: wishes.length + parked.length }, { v: 'record', label: t('record') }, { v: 'journal', label: t('journal') }]} />

      <Swipe page={ORDER.indexOf(tab)} min={0} max={ORDER.length - 1} onPage={(i) => setTab(ORDER[i])} render={(i) => { const tab = ORDER[i]; return (
      <View style={{ minHeight: 360 }}>
      {tab === 'wall' && (
        <>
          {!doing.length && emptyAdd(t('libEmpty'), 'doing')}
          {wall.length > 0 && (
            <Row gap={6} style={{ alignItems: 'flex-start', paddingHorizontal: 6 }}>
              {[0, 1].map((col) => <View key={col} style={{ flex: 1, gap: 6 }}>{[...wall, ...(doing.length ? [addTile(120, 'doing')] : [])].filter((_, i) => i % 2 === col)}</View>)}
            </Row>
          )}
        </>
      )}

      {tab === 'later' && (
        <View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 6, paddingTop: 6 }}>
            {wishes.map((i) => <View key={i.id} style={{ width: cell }}>{picture(i, cell)}</View>)}
            {wishes.length > 0 && <View style={{ width: cell }}>{addTile(cell, 'someday')}</View>}
          </View>
          {!wishes.length && emptyAdd(t('libSomedayEmpty'), 'someday')}
          {parked.length > 0 && (
            <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
              <Txt w={700} size={13} color={c.muted}>{t('habitsH')}</Txt>
              {parked.map((h) => (
                <SwipeRow key={h.id} name={h.name} onEdit={() => open(HabitSheet, { habit: h })} onDelete={() => store.deleteHabit(h.id)}>
                <Card style={{ marginBottom: 8 }}>
                  <Row style={{ padding: 12 }}>
                    <HabitIcon icon={h.icon} size={22} color={h.color} />
                    <Tap onPress={() => router.push(`/habit/${h.id}`)} style={{ flex: 1 }}>
                      <Txt numberOfLines={1}>{h.name}</Txt>
                      <Txt size={12} color={c.muted} numberOfLines={1}>{h.startOn ? t('startsOn', { d: shortDate(fromKey(h.startOn), cal) }) : scheduleLabel(h)}</Txt>
                    </Tap>
                    <Chip label={t('startNow')} onPress={() => store.upsertHabit({ id: h.id, name: h.name, order: undefined, ...resume(h) })} />
                  </Row>
                </Card>
                </SwipeRow>
              ))}
            </View>
          )}
        </View>
      )}

      {tab === 'record' && (
        <View style={{ paddingHorizontal: 16, gap: 10 }}>
          <ProgressCard habits={sortHabits(data.habits)} checkIns={data.checkIns} cal={cal} anchor={today()} />
          {streaks.filter((s) => s.current > 0).sort((x, y) => y.current - x.current).map((s) => (
            <Card key={s.h.id}>
              <Row style={{ padding: 12 }}>
                <HabitIcon icon={s.h.icon} size={22} color={s.h.color} />
                <Txt style={{ flex: 1 }} numberOfLines={1}>{s.h.name}</Txt>
                <Txt color={c.muted}>{t('badgeStreak', { n: s.current })}</Txt>
              </Row>
            </Card>
          ))}
          {learned.length > 0 && <Txt w={700} size={13} color={c.muted} style={{ marginTop: 8 }}>{t('learnedAll')}</Txt>}
          {learned.map((l) => words(l.id, l.note, l.from))}
          {/* What has been finished, grouped by type, newest first. */}
          <Txt w={700} size={16} style={{ marginTop: 8 }}>{t('libDone')}</Txt>
          {!done.length && <Txt color={c.muted}>{t('libDoneEmpty')}</Txt>}
          {typeIds().map((k) => {
            const group = done.filter((i) => i.kind === k).sort((x, y) => (y.doneAt ?? 0) - (x.doneAt ?? 0))
            return group.length ? (
              <View key={k} style={{ gap: 8 }}>
                <Txt w={700} size={13} color={c.muted}>{kindLabel(k)} · {num(group.length)}</Txt>
                {group.map((i) => (
                  <Card key={i.id}>
                    <Tap onPress={() => openItem(i.id)} onLongPress={() => itemMenu(i)} delayLongPress={350} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
                      <ItemTile item={i} cats={data.categories} size={40} />
                      <View style={{ flex: 1 }}>
                        <Txt w={600} numberOfLines={1}>{i.title}</Txt>
                        <Txt size={12} color={c.muted} numberOfLines={1}>{[progressLabel(i, data.progress), i.doneAt ? shortDate(new Date(i.doneAt), cal) : ''].filter(Boolean).join(' · ')}</Txt>
                      </View>
                    </Tap>
                  </Card>
                ))}
              </View>
            ) : null
          })}
        </View>
      )}

      {tab === 'journal' && <JournalList />}
      </View>
      ) }} />
    </ScrollView>
  )
}
