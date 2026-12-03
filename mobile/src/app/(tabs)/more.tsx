import { useState, type ReactNode } from 'react'
import { Image, ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { Pencil, Plus, Settings2 } from 'lucide-react-native'
import type { ItemKind, LibItem } from '../../lib/types'
import { addDays, fromKey, shortDate, today } from '../../lib/date'
import { num, t, type TKey } from '../../lib/i18n'
import { progressOf } from '../../lib/library'
import { spriteId } from '../../lib/icons'
import { stats, useStore } from '../../lib/store'
import { Card, Chip, HabitIcon, Row, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { Group } from '../../ui/rows'
import { PageTabs } from '../../ui/Page'
import { useOpenSheet } from '../../ui/Sheet'
import { Heatmap } from '../../ui/Heatmap'
import { LinkRow } from '../../ui/LinkRow'
import { look, pctText } from '../../ui/libui'
import { NAV_TABS, TAB_META, navTabs, routeOf } from '../../ui/nav'
import { ItemSheet, ProfileSheet } from '../../sheets'

type Tab = 'wall' | 'later' | 'record'
type Group_ = { key: string; label: TKey; icon: string; kinds: ItemKind[] }
const HIGHLIGHTS: Group_[] = [
  { key: 'read', label: 'hlRead', icon: 'book', kinds: ['book', 'link', 'custom'] },
  { key: 'watch', label: 'hlWatch', icon: 'ticket', kinds: ['movie', 'series', 'video'] },
  { key: 'learn', label: 'hlLearn', icon: 'study', kinds: ['course'] },
  { key: 'go', label: 'hlGo', icon: 'suitcase', kinds: ['trip'] },
]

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
  const pinnedTabs = navTabs(data.settings.navTabs)
  const rest = NAV_TABS.filter((x) => !pinnedTabs.includes(x))

  const doing = data.items.filter((i) => i.status === 'doing')
  const wishes = data.items.filter((i) => i.status === 'someday')
  const done = data.items.filter((i) => i.status === 'done')
  const streaks = data.habits.map((h) => ({ h, ...stats(h, data.checkIns[h.id]) }))
  const streak = Math.max(0, ...streaks.map((s) => s.current))
  const group = HIGHLIGHTS.find((x) => x.key === filter)
  const later = wishes.filter((i) => !group || group.kinds.includes(i.kind))
  const pinnedNotes = Object.entries(data.journal).filter(([, e]) => e.pinned && e.text.trim()).sort(([x], [y]) => y.localeCompare(x))
  const learned = data.items.flatMap((i) => {
    const walk = (list: NonNullable<LibItem['parts']>): { id: string; note: string; from: string }[] =>
      list.flatMap((p) => [...(p.note ? [{ id: p.id, note: p.note, from: `${i.title} · ${p.title}` }] : []), ...walk(p.children ?? [])])
    return walk(i.parts ?? [])
  })
  const openItem = (id: string) => router.push(`/item/${id}`)

  const picture = (it: LibItem, height: number, tag?: string) => {
    const l = look(it, data.categories)
    return (
      <Tap key={it.id} onPress={() => openItem(it.id)} style={{ height, borderRadius: 14, overflow: 'hidden', backgroundColor: l.color + '40', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8 }}>
        {it.photo
          ? <Image source={{ uri: it.photo }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} resizeMode="cover" />
          : <><HabitIcon icon={l.icon} size={48} color={l.color} /><Txt size={13} w={600} numberOfLines={2} style={{ textAlign: 'center' }}>{it.title}</Txt></>}
        {(!!tag || !!it.photo) && (
          <View style={{ position: 'absolute', bottom: 6, start: 6, maxWidth: '90%', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: c.card + 'd9' }}>
            <Txt size={10.5} numberOfLines={1}>{it.photo ? it.title : tag}</Txt>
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
    ...doing.map((i, n) => { const p = progressOf(i, data.progress).pct; return picture(i, n % 2 ? 120 : 160, p === null ? undefined : pctText(p)) }),
    ...pinnedNotes.map(([k, e]) => words(k, e.text.trim(), shortDate(fromKey(k), cal), () => router.push(`/journal/${k}`))),
    ...(streak >= 7 ? [badge('streak', 'run', t('badgeStreak', { n: streak }))] : []),
    ...wishes.slice(0, 6).map((i, n) => picture(i, n % 2 ? 150 : 115, t('wish'))),
    ...(done.length ? [badge('done', 'book', t('badgeDone', { n: done.length }))] : []),
  ]
  const cell = Math.floor((width - 4) / 3)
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
      <View style={{ height: 150 + insets.top }}>
        {profile.cover
          ? <Image source={{ uri: profile.cover }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          : (
            <Svg width="100%" height="100%" viewBox="0 0 314 170" preserveAspectRatio="none">
              <Rect width={314} height={170} fill="#f4d9cc" />
              <Circle cx={232} cy={62} r={30} fill="#fff3d6" />
              <Path d="M0 118Q70 70 150 112T314 96V170H0Z" fill="#a9bfa1" />
              <Path d="M0 140Q90 106 190 142T314 130V170H0Z" fill="#6f8f64" />
            </Svg>
          )}
        <Row gap={8} style={{ position: 'absolute', top: insets.top + 10, end: 14 }}>
          {round(<Pencil size={17} color={c.ink} />, () => open(ProfileSheet, {}), t('editProfile'))}
          {round(<Settings2 size={18} color={c.ink} />, () => router.push('/settings' as never), t('settings'))}
        </Row>
      </View>

      <View style={{ alignItems: 'center', marginTop: -46, paddingHorizontal: 20, gap: 4 }}>
        <Tap onPress={() => open(ProfileSheet, {})} style={{ width: 92, height: 92, borderRadius: 46, borderWidth: 4, borderColor: c.bg, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {profile.avatar ? <Image source={{ uri: profile.avatar }} style={{ width: '100%', height: '100%' }} /> : <HabitIcon icon={spriteId('tea')} size={56} />}
        </Tap>
        <Txt w={700} size={21}>{profile.name || t('meTab')}</Txt>
        {!!profile.bio && <Txt size={13.5} color={c.ink2} style={{ textAlign: 'center' }}>{profile.bio}</Txt>}
        <Row gap={24} style={{ marginTop: 8 }}>
          {count(streak, 'streak')}
          {count(done.length, 'libDone')}
          {count(wishes.length, 'wishes')}
        </Row>
      </View>

      <Row gap={14} style={{ justifyContent: 'center', marginTop: 16 }}>
        {HIGHLIGHTS.map((h) => {
          const on = tab === 'later' && filter === h.key
          return (
            <Tap key={h.key} onPress={() => { haptic('select'); setFilter(on ? null : h.key); setTab('later') }} style={{ alignItems: 'center', gap: 5 }}>
              <View style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 2, borderColor: on ? c.accent : c.line2, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
                <HabitIcon icon={spriteId(h.icon)} size={32} />
              </View>
              <Txt size={11.5}>{t(h.label)}</Txt>
            </Tap>
          )
        })}
      </Row>

      {rest.length > 0 && (
        <View style={{ paddingHorizontal: 16 }}>
          <Group>
            {rest.map((x) => {
              const { I, k } = TAB_META[routeOf(x)]
              return <LinkRow key={x} I={I} k={k} onPress={() => router.navigate(`/(tabs)/${routeOf(x)}` as never)} />
            })}
          </Group>
        </View>
      )}

      <PageTabs value={tab} onChange={setTab} tabs={[{ v: 'wall', label: t('wall') }, { v: 'later', label: t('sSomeday'), n: wishes.length }, { v: 'record', label: t('record') }]} />

      {tab === 'wall' && (wall.length ? (
        <Row gap={6} style={{ alignItems: 'flex-start', paddingHorizontal: 6 }}>
          {[0, 1].map((col) => <View key={col} style={{ flex: 1, gap: 6 }}>{wall.filter((_, i) => i % 2 === col)}</View>)}
        </Row>
      ) : <Txt color={c.muted} style={{ textAlign: 'center', padding: 24 }}>{t('wallEmpty')}</Txt>)}

      {tab === 'later' && (
        <View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
            {later.map((i) => <View key={i.id} style={{ width: cell }}>{picture(i, cell)}</View>)}
          </View>
          {!later.length && <Txt color={c.muted} style={{ textAlign: 'center', padding: 24 }}>{t('libSomedayEmpty')}</Txt>}
          <View style={{ alignItems: 'center', marginTop: 12 }}>
            <Chip label={t('libAdd')} icon={<Plus size={14} color={c.muted} />} onPress={() => open(ItemSheet, {})} />
          </View>
        </View>
      )}

      {tab === 'record' && (
        <View style={{ paddingHorizontal: 16, gap: 10 }}>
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
    </ScrollView>
  )
}
