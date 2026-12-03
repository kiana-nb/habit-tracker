import { useState, type ReactNode } from 'react'
import { Image, ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { Pencil, Plus, Settings2 } from 'lucide-react-native'
import type { LibItem } from '../../lib/types'
import { addDays, fromKey, isParked, resume, scheduleLabel, shortDate, today } from '../../lib/date'
import { num, t, type TKey } from '../../lib/i18n'
import { progressOf, typeIds } from '../../lib/library'
import { spriteId } from '../../lib/icons'
import { stats, useStore } from '../../lib/store'
import { Card, Chip, HabitIcon, Row, Tap, Tile, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { PageTabs } from '../../ui/Page'
import { Swipe } from '../../ui/Swipe'
import { useOpenSheet } from '../../ui/Sheet'
import { Heatmap } from '../../ui/Heatmap'
import { Bar, amountText, kindLabel, look, pctText, spriteOf } from '../../ui/libui'
import { Avatar } from '../../ui/Avatar'
import { useConfirm, useMenu } from '../../ui/Confirm'
import { SwipeRow } from '../../ui/SwipeRow'
import { HabitSheet, ItemSheet, ProfileSheet, TypeSheet } from '../../sheets'

type Tab = 'wall' | 'later' | 'record'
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
  const profile = data.settings.profile ?? {}
  const cal = data.settings.calendar

  const used = typeIds().filter((k) => data.items.some((i) => i.kind === k))
  const kind = filter && used.includes(filter) ? filter : null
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
  // Neighbours are the items of the same status that are on screen with it.
  const itemMenu = (it: LibItem) => {
    const list = items.filter((x) => x.status === it.status)
    const at = list.findIndex((x) => x.id === it.id)
    haptic('select')
    menu({ title: it.title, actions: [
      { label: t('edit'), onPress: () => open(ItemSheet, { item: it }) },
      ...(at > 0 ? [{ label: t('moveEarlier'), onPress: () => store.swapItems(it.id, list[at - 1].id) }] : []),
      ...(at < list.length - 1 ? [{ label: t('moveLater'), onPress: () => store.swapItems(it.id, list[at + 1].id) }] : []),
      { label: t('swipeDelete'), danger: true, onPress: () => ask({ title: it.title, message: t('swipeWarn'), onConfirm: () => store.deleteItem(it.id) }) },
    ] })
  }
  const picture = (it: LibItem, height: number, tag?: string) => {
    const l = look(it, data.categories)
    const pr = progressOf(it, data.progress)
    const photo = l.icon.startsWith('p:') ? l.icon.slice(2) : undefined
    // The tall wall tiles have room for the numbers; the small grid keeps the title and bar.
    const roomy = height >= 150
    const sub = amountText(it, pr) || (tag ?? kindLabel(it.kind))
    return (
      <Tap key={it.id} onPress={() => openItem(it.id)} onLongPress={() => itemMenu(it)} delayLongPress={350} style={{ height, borderRadius: 14, overflow: 'hidden', backgroundColor: c.card, borderWidth: 0.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8 }}>
        {photo
          ? <Image source={{ uri: photo }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} resizeMode="cover" />
          : (
            <>
              <Tile color={l.color} size={roomy ? 60 : 44} icon={<HabitIcon icon={l.icon} size={roomy ? 34 : 24} color={l.color} />} />
              <Txt size={13} w={600} numberOfLines={roomy ? 2 : 1} style={{ textAlign: 'center' }}>{it.title}</Txt>
              {roomy && <Txt size={11.5} color={c.muted} numberOfLines={1}>{pr.pct !== null && pr.total ? `${pctText(pr.pct)} · ${sub}` : sub}</Txt>}
              {pr.pct !== null && it.status !== 'done' && <View style={{ alignSelf: 'stretch', paddingHorizontal: 6 }}><Bar pct={pr.pct} color={l.color} /></View>}
            </>
          )}
        {!!photo && (
          <View style={{ position: 'absolute', bottom: 6, start: 6, maxWidth: '90%', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: c.card + 'd9' }}>
            <Txt size={10.5} numberOfLines={1}>{pr.pct !== null ? `${it.title} · ${pctText(pr.pct)}` : it.title}</Txt>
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
    ...doing.map((i, n) => picture(i, n % 2 ? 160 : 184)),
    ...pinnedNotes.map(([k, e]) => words(k, e.text.trim(), shortDate(fromKey(k), cal), () => router.push(`/journal/${k}`))),
    ...(streak >= 7 ? [badge('streak', 'run', t('badgeStreak', { n: streak }))] : []),
    ...(done.length ? [badge('done', 'book', t('badgeDone', { n: done.length }))] : []),
  ]
  // Three tiles a row, with the same 6pt gutter as the wall.
  const cell = Math.floor((width - 24) / 3)
  const yearDays = Array.from({ length: 364 }, (_, i) => addDays(today(), i - 363))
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
        {profile.cover
          ? <Image source={{ uri: profile.cover }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          : (
            <Svg width="100%" height="100%" viewBox="0 0 314 170" preserveAspectRatio="none">
              <Rect width={314} height={170} fill="#f4d9cc" />
              <Circle cx={232} cy={62} r={30} fill="#fff3d6" />
              <Path d="M0 118Q70 70 150 112T314 96V170H0Z" fill={c.accent} fillOpacity={0.55} />
              <Path d="M0 140Q90 106 190 142T314 130V170H0Z" fill={c.accent} />
            </Svg>
          )}
        <Row gap={8} style={{ position: 'absolute', top: insets.top + 10, end: 14 }}>
          {round(<Pencil size={17} color={c.ink} />, () => open(ProfileSheet, {}), t('editProfile'))}
          {round(<Settings2 size={18} color={c.ink} />, () => router.push('/settings' as never), t('settings'))}
        </Row>
      </View>

      <View style={{ alignItems: 'center', marginTop: -46, paddingHorizontal: 20, gap: 4 }}>
        <Tap onPress={() => open(ProfileSheet, {})} style={{ width: 92, height: 92, borderRadius: 46, borderWidth: 4, borderColor: c.bg, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Avatar value={profile.avatar} size={84} icon={68} />
        </Tap>
        <Txt w={700} size={21}>{profile.name || t('meTab')}</Txt>
        {!!profile.bio && <Txt size={13.5} color={c.ink2} style={{ textAlign: 'center' }}>{profile.bio}</Txt>}
        <Row gap={24} style={{ marginTop: 8 }}>
          {count(streak, 'streak')}
          {count(done.length, 'libDone')}
          {count(wishes.length, 'wishes')}
        </Row>
      </View>

      <Row gap={6} style={{ justifyContent: 'center', flexWrap: 'wrap', paddingHorizontal: 16, marginTop: 16 }}>
        {used.map((k) => <Chip key={k} label={kindLabel(k)} on={kind === k} icon={<HabitIcon icon={spriteOf(k)} size={13} />} onPress={() => { haptic('select'); setFilter(kind === k ? null : k) }} />)}
        <Chip label={t('newType')} icon={<Plus size={13} color={c.muted} />} onPress={() => open(TypeSheet, {})} />
      </Row>
      <View style={{ alignItems: 'center', marginTop: 10 }}>
        <Chip label={t('libAdd')} on icon={<Plus size={14} color={c.accentInk} />} onPress={() => open(ItemSheet, {})} />
      </View>

      <PageTabs value={tab} onChange={setTab} tabs={[{ v: 'wall', label: t('wall') }, { v: 'later', label: t('sSomeday'), n: wishes.length + parked.length }, { v: 'record', label: t('record') }]} />

      <Swipe onStep={(step) => { const order: Tab[] = ['wall', 'later', 'record']; const next = order[order.indexOf(tab) + step]; if (next) setTab(next) }}>
      <View style={{ minHeight: 360 }}>
      {tab === 'wall' && (wall.length ? (
        <Row gap={6} style={{ alignItems: 'flex-start', paddingHorizontal: 6 }}>
          {[0, 1].map((col) => <View key={col} style={{ flex: 1, gap: 6 }}>{wall.filter((_, i) => i % 2 === col)}</View>)}
        </Row>
      ) : <Txt color={c.muted} style={{ textAlign: 'center', padding: 24 }}>{t('wallEmpty')}</Txt>)}

      {tab === 'later' && (
        <View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 6, paddingTop: 6 }}>
            {wishes.map((i) => <View key={i.id} style={{ width: cell }}>{picture(i, cell)}</View>)}
          </View>
          {!wishes.length && !parked.length && <Txt color={c.muted} style={{ textAlign: 'center', padding: 24 }}>{t('libSomedayEmpty')}</Txt>}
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
          {done.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {done.map((i) => <View key={i.id} style={{ width: Math.floor((width - 44) / 3) }}>{picture(i, Math.floor((width - 44) / 3))}</View>)}
            </View>
          )}
          <Card style={{ padding: 14 }}>
            <Heatmap habits={data.habits} checkIns={data.checkIns} cal={cal} days={yearDays} />
          </Card>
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
        </View>
      )}
      </View>
      </Swipe>
    </ScrollView>
  )
}
