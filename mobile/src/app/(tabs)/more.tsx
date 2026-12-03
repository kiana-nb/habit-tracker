import { useState } from 'react'
import { Alert, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist'
import {
  Bell, BellRing, CalendarDays, Check, ChevronLeft, ChevronRight, Download, Ellipsis, Eye, EyeOff, FileSpreadsheet, GripVertical,
  HardDrive, House, Vibrate, Languages, Moon, Tags, Upload, type LucideIcon,
} from 'lucide-react-native'
import type { AppData, CalendarMode, HomeSection, Lang, NavTab, Theme } from '../../lib/types'
import { longDate, today } from '../../lib/date'
import { getLang, isRtl, num, setLang, t, type TKey } from '../../lib/i18n'
import { saveData, useStore } from '../../lib/store'
import { exportCSV, exportJSON, pickImport } from '../../lib/backup'
import { nextReminder, requestPermission, sendTest, useNotifState } from '../../lib/notifications'
import { Btn, Card, Hint, Row, Seg, SwitchRow, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { HOME_SECTIONS, NAV_TABS, TAB_META, homeOrder, navTabs, routeOf } from '../../ui/nav'
import { CategoriesPanel } from '../../sheets'
import { applyDirection } from '../../lib/direction'

const HOME_LABEL: Record<HomeSection, TKey> = { habits: 'myHabits', journal: 'journal', continue: 'libContinue', tasks: 'tasksToday' }
const APP_VERSION = '2.0.0'

function Panel({ I, title, children }: { I?: LucideIcon; title?: string; children: React.ReactNode }) {
  const { c } = useTheme()
  return (
    <Card style={{ padding: 14, marginTop: 12 }}>
      {title && <Row gap={7} style={{ marginBottom: 8 }}>{I && <I size={17} color={c.muted} />}<Txt w={700} size={16}>{title}</Txt></Row>}
      {children}
    </Card>
  )
}

export default function More() {
  const store = useStore()
  const { data } = store
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [msg, setMsg] = useState('')
  const { calendar: cal, lang, theme } = data.settings
  const pinned = navTabs(data.settings.navTabs)
  const rest = NAV_TABS.filter((x) => !pinned.includes(x))
  const Go = isRtl() ? ChevronLeft : ChevronRight

  const changeLang = async (l: Lang) => {
    if (l === lang) return
    const next: AppData = { ...data, settings: { ...data.settings, lang: l } }
    await saveData(next)
    setLang(l)
    store.setSettings({ lang: l })
    try { await applyDirection(l) } catch { setMsg(t('restartLang')) }
  }
  const onImport = async () => {
    try {
      const next = await pickImport()
      if (!next) return
      Alert.alert(t('importFile'), t('importConfirm', { n: next.habits.length }), [
        { text: getLang() === 'fa' ? 'لغو' : 'Cancel', style: 'cancel' },
        { text: 'OK', onPress: async () => { store.replaceAll(next); await saveData(next); setMsg(t('imported', { n: next.habits.length })); if (next.settings.lang !== lang) await applyDirection(next.settings.lang) } },
      ])
    } catch { setMsg(t('badFile')) }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}>
      <Txt w={700} size={30}>{t('moreTab')}</Txt>

      <Card style={{ marginTop: 12 }}>
        {rest.map((x) => {
          const { I, k } = TAB_META[routeOf(x)]
          return (
            <Tap key={x} onPress={() => router.navigate(`/(tabs)/${routeOf(x)}` as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><I size={18} color={c.accentInk} /></View>
              <Txt w={600} size={16} style={{ flex: 1 }}>{t(k)}</Txt>
              <Go size={18} color={c.faint} />
            </Tap>
          )
        })}
      </Card>

      <NavOrderPanel />

      <Txt w={700} size={20} style={{ marginTop: 24 }}>{t('settings')}</Txt>
      <Panel>
        {([
          [Moon, t('theme'), <Seg key="th" small value={theme} onChange={(v: Theme) => store.setSettings({ theme: v })} options={[{ v: 'system', label: t('themeSystem') }, { v: 'light', label: t('themeLight') }, { v: 'dark', label: t('themeDark') }]} />],
          [Languages, t('language'), <Seg key="lg" small value={lang} onChange={(v: Lang) => void changeLang(v)} options={[{ v: 'fa', label: 'فارسی' }, { v: 'en', label: 'English' }]} />],
          [CalendarDays, t('calendar'), <Seg key="cl" small value={cal} onChange={(v: CalendarMode) => store.setSettings({ calendar: v })} options={[{ v: 'jalali', label: t('jalali') }, { v: 'gregorian', label: t('gregorian') }, { v: 'both', label: t('both') }]} />],
        ] as [LucideIcon, string, React.ReactNode][]).map(([I, label, ctl]) => (
          <View key={label} style={{ marginBottom: 12 }}>
            <Row gap={7} style={{ marginBottom: 6 }}><I size={16} color={c.muted} /><Txt w={600}>{label}</Txt></Row>
            {ctl}
          </View>
        ))}
        <SwitchRow icon={<Vibrate size={16} color={c.muted} />} label={t('vibration')} value={data.settings.haptics !== false} onChange={(v) => store.setSettings({ haptics: v })} />
        <Hint>{t('todayIs', { d: longDate(today(), cal) })}</Hint>
      </Panel>

      <HomeOrderPanel />

      <Panel I={Tags} title={t('categories')}><CategoriesPanel /></Panel>

      <NotifPanel data={data} />

      <Panel I={HardDrive} title={t('backup')}>
        <View style={{ gap: 8 }}>
          <Btn kind="soft" label={t('exportJson')} icon={<Download size={17} color={c.ink} />} onPress={() => void exportJSON(data)} />
          <Btn kind="soft" label={t('exportCsv')} icon={<FileSpreadsheet size={17} color={c.ink} />} onPress={() => void exportCSV(data)} />
          <Btn kind="soft" label={t('importFile')} icon={<Upload size={17} color={c.ink} />} onPress={() => void onImport()} />
        </View>
        {!!msg && <Hint>{msg}</Hint>}
      </Panel>

      <Txt size={12} color={c.faint} style={{ textAlign: 'center', marginTop: 20 }}>{t('appTitle')} · v{num(APP_VERSION)}</Txt>
    </ScrollView>
  )
}

/** Hold a page and drag it: the first two sit in the bottom bar, in this order; the third stays in More. */
function NavOrderPanel() {
  const store = useStore()
  const { c } = useTheme()
  const pinned = navTabs(store.data.settings.navTabs)
  const order: NavTab[] = [...pinned, ...NAV_TABS.filter((x) => !pinned.includes(x))]
  const render = ({ item, drag, isActive, getIndex }: RenderItemParams<NavTab>) => {
    const { I, k } = TAB_META[routeOf(item)]
    const index = getIndex() ?? 0
    return (
      <View>
        {index === 2 && <Txt size={12.5} w={600} color={c.muted} style={{ marginBottom: 6 }}>{t('navInMore')}</Txt>}
        <Tap onLongPress={drag} delayLongPress={250}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 10, borderRadius: 12, marginBottom: 6, backgroundColor: isActive ? c.accentSoft : c.surface, opacity: index === 2 && !isActive ? 0.6 : 1 }}>
          <I size={19} color={index < 2 ? c.accentInk : c.muted} />
          <Txt w={600} style={{ flex: 1 }}>{t(k)}</Txt>
          <GripVertical size={18} color={c.faint} />
        </Tap>
      </View>
    )
  }
  return (
    <Panel I={Ellipsis} title={t('navBar')}>
      <Hint style={{ marginTop: 0, marginBottom: 10 }}>{t('navBarHint')}</Hint>
      <DraggableFlatList scrollEnabled={false} data={order} keyExtractor={(x) => x} renderItem={render}
        onDragBegin={() => haptic('select')} onDragEnd={({ data: next }) => store.setSettings({ navTabs: next.slice(0, 2) })} />
    </Panel>
  )
}

/** Hold a section and drag it to change Today's order; the eye hides it. */
function HomeOrderPanel() {
  const store = useStore()
  const { c } = useTheme()
  const order = homeOrder(store.data.settings.homeOrder)
  const hidden = store.data.settings.homeHidden ?? []
  const toggle = (s: HomeSection) => store.setSettings({ homeHidden: hidden.includes(s) ? hidden.filter((x) => x !== s) : [...hidden, s] })
  const custom = order.some((x, i) => x !== HOME_SECTIONS[i]) || hidden.length > 0
  const render = ({ item, drag, isActive, getIndex }: RenderItemParams<HomeSection>) => (
    
      <Tap onLongPress={drag} delayLongPress={250}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 12, marginBottom: 6, backgroundColor: isActive ? c.accentSoft : c.surface, opacity: hidden.includes(item) ? 0.5 : 1 }}>
        <Txt w={700} color={c.muted} style={{ width: 18 }}>{num((getIndex() ?? 0) + 1)}</Txt>
        <Txt w={600} style={{ flex: 1 }}>{t(HOME_LABEL[item])}</Txt>
        <Tap onPress={() => toggle(item)} style={{ padding: 6 }}>{hidden.includes(item) ? <EyeOff size={18} color={c.muted} /> : <Eye size={18} color={c.ink2} />}</Tap>
        <GripVertical size={18} color={c.faint} />
      </Tap>
    
  )
  return (
    <Panel I={House} title={t('homeOrder')}>
      <Hint style={{ marginTop: 0, marginBottom: 10 }}>{t('homeOrderHint')}</Hint>
      <DraggableFlatList scrollEnabled={false} data={order} keyExtractor={(x) => x} renderItem={render}
        onDragBegin={() => haptic('select')} onDragEnd={({ data: next }) => store.setSettings({ homeOrder: next })} />
      {custom && <Tap onPress={() => store.setSettings({ homeOrder: undefined, homeHidden: undefined })} style={{ padding: 6 }}><Txt w={600} color={c.accentInk}>{t('resetOrder')}</Txt></Tap>}
    </Panel>
  )
}

function NotifPanel({ data }: { data: AppData }) {
  const { c } = useTheme()
  const [state, setState] = useNotifState()
  const next = nextReminder(data)
  return (
    <Panel I={Bell} title={t('notifications')}>
      {state === 'denied' && <Txt size={13} color={c.danger}>{t('notifDenied')}</Txt>}
      {state === 'default' && <Btn label={t('notifEnable')} icon={<Bell size={17} color={c.onAccent} />} onPress={async () => setState(await requestPermission())} />}
      {state === 'granted' && (
        <View style={{ gap: 8 }}>
          <Row gap={6}><Check size={16} color={c.accent} /><Txt color={c.accentInk} w={600}>{t('notifOn')}</Txt></Row>
          <Btn kind="soft" label={t('notifTest')} icon={<BellRing size={17} color={c.ink} />} onPress={() => void sendTest()} />
        </View>
      )}
      {next && <Hint>{t('nextReminder', { name: next.name, time: next.time })}</Hint>}
      <Hint>{t('notifHint')}</Hint>
    </Panel>
  )
}
