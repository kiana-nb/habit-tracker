import { useState } from 'react'
import { View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist'
import { Download, Eye, EyeOff, FileSpreadsheet, GripVertical, Upload } from 'lucide-react-native'
import type { AccentName, AppData, CalendarMode, HomeSection, Lang, NavTab, Theme } from '../../lib/types'
import { longDate, today } from '../../lib/date'
import { getLang, num, setLang, t, type TKey } from '../../lib/i18n'
import { saveData, useStore } from '../../lib/store'
import { exportCSV, exportJSON, pickImport } from '../../lib/backup'
import { nextReminder, requestPermission, useNotifState } from '../../lib/notifications'
import { applyDirection } from '../../lib/direction'
import { Btn, Card, HabitIcon, Hint, Label, Row, Tap, Toggle, Txt, haptic } from '../../ui/kit'
import { useConfirm } from '../../ui/Confirm'
import { ACCENTS, useTheme } from '../../ui/theme'
import { Group, OptionRow, PickRow } from '../../ui/rows'
import { Page } from '../../ui/Page'
import { HOME_SECTIONS, NAV_TABS, TAB_META, homeOrder, navTabs, routeOf } from '../../ui/nav'
import { SECTION_TITLE, type SettingsSection } from '../../ui/settingsSections'
import { CategoriesPanel, TypeForm } from '../../sheets'
import { typeIds, unitOf } from '../../lib/library'
import { kindLabel, spriteOf, unitLabel } from '../../ui/libui'

const HOME_LABEL: Record<HomeSection, TKey> = { habits: 'myHabits', journal: 'journal', continue: 'libContinue', tasks: 'tasksToday' }

function Panel({ children }: { children: React.ReactNode }) {
  return <Card style={{ padding: 14, marginTop: 14 }}>{children}</Card>
}

export default function Settings() {
  const { section } = useLocalSearchParams<{ section: SettingsSection }>()
  const { data } = useStore()
  const body: Record<SettingsSection, React.ReactNode> = {
    appearance: <Appearance />,
    language: <Language />,
    navbar: <NavOrderPanel />,
    today: <HomeOrderPanel />,
    categories: <Panel><CategoriesPanel /></Panel>,
    types: <TypesPanel />,
    notifications: <NotifPanel data={data} />,
    backup: <Backup />,
  }
  const key: SettingsSection = section in body ? section : 'appearance'
  return <Page title={t(SECTION_TITLE[key])}>{body[key]}</Page>
}

function Appearance() {
  const store = useStore()
  const { theme, haptics } = store.data.settings
  const set = (v: Theme) => store.setSettings({ theme: v })
  const on = haptics !== false
  const { dark } = useTheme()
  const accent = store.data.settings.accent ?? 'sage'
  return (
    <>
      <Label>{t('mainColor')}</Label>
      <Group style={{ marginTop: 0 }}>
        {(Object.keys(ACCENTS) as AccentName[]).map((a) => (
          <OptionRow key={a} stay label={t(('ac' + a[0].toUpperCase() + a.slice(1)) as TKey)} on={accent === a} onPress={() => store.setSettings({ accent: a })}
            icon={<View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ACCENTS[a][dark ? 1 : 0].accent }} />} />
        ))}
      </Group>
      <Label>{t('theme')}</Label>
      <Group style={{ marginTop: 0 }}>
        {([['system', 'themeSystem'], ['light', 'themeLight'], ['dark', 'themeDark']] as [Theme, TKey][]).map(([v, k]) => <OptionRow key={v} stay label={t(k)} on={theme === v} onPress={() => set(v)} />)}
      </Group>
      <Group>
        <Tap onPress={() => store.setSettings({ haptics: !on })}>
          <Row style={{ minHeight: 48, paddingHorizontal: 14 }}>
            <Txt style={{ flex: 1 }}>{t('vibration')}</Txt>
            <Toggle value={on} onChange={(v) => store.setSettings({ haptics: v })} />
          </Row>
        </Tap>
      </Group>
    </>
  )
}

function Language() {
  const store = useStore()
  const { data } = store
  const { calendar: cal, lang } = data.settings
  const [msg, setMsg] = useState('')
  const changeLang = async (l: Lang) => {
    if (l === lang) return
    const next: AppData = { ...data, settings: { ...data.settings, lang: l } }
    await saveData(next)
    setLang(l)
    store.setSettings({ lang: l })
    try { await applyDirection(l) } catch { setMsg(t('restartLang')) }
  }
  return (
    <>
      <Label>{t('language')}</Label>
      <Group style={{ marginTop: 0 }}>
        <OptionRow stay label="فارسی" on={lang === 'fa'} onPress={() => void changeLang('fa')} />
        <OptionRow stay label="English" on={lang === 'en'} onPress={() => void changeLang('en')} />
      </Group>
      {!!msg && <Hint>{msg}</Hint>}
      <Label>{t('calendar')}</Label>
      <Group style={{ marginTop: 0 }}>
        {(['jalali', 'gregorian', 'both'] as CalendarMode[]).map((v) => <OptionRow key={v} stay label={t(v)} on={cal === v} onPress={() => store.setSettings({ calendar: v })} />)}
      </Group>
      <Hint style={{ marginHorizontal: 14 }}>{t('todayIs', { d: longDate(today(), cal) })}</Hint>
    </>
  )
}

function Backup() {
  const [ask, confirmSheet] = useConfirm()
  const store = useStore()
  const { data } = store
  const { c } = useTheme()
  const [msg, setMsg] = useState('')
  const lang = data.settings.lang
  const onImport = async () => {
    try {
      const next = await pickImport()
      if (!next) return
      ask({ title: t('importFile'), message: t('importConfirm', { n: next.habits.length }), action: 'OK', onConfirm: () => void (async () => { store.replaceAll(next); await saveData(next); setMsg(t('imported', { n: next.habits.length })); if (next.settings.lang !== lang) await applyDirection(next.settings.lang) })() })
    } catch { setMsg(t('badFile')) }
  }

  return (
    <Panel>
      <View style={{ gap: 8 }}>
        <Btn kind="soft" label={t('exportJson')} icon={<Download size={17} color={c.ink} />} onPress={() => void exportJSON(data)} />
        <Btn kind="soft" label={t('exportCsv')} icon={<FileSpreadsheet size={17} color={c.ink} />} onPress={() => void exportCSV(data)} />
        <Btn kind="soft" label={t('importFile')} icon={<Upload size={17} color={c.ink} />} onPress={() => void onImport()} />
      </View>
      {!!msg && <Hint>{msg}</Hint>}
      {confirmSheet}
    </Panel>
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
    <Panel>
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
    <Panel>
      <Hint style={{ marginTop: 0, marginBottom: 10 }}>{t('homeOrderHint')}</Hint>
      <DraggableFlatList scrollEnabled={false} data={order} keyExtractor={(x) => x} renderItem={render}
        onDragBegin={() => haptic('select')} onDragEnd={({ data: next }) => store.setSettings({ homeOrder: next })} />
      {custom && <Tap onPress={() => store.setSettings({ homeOrder: undefined, homeHidden: undefined })} style={{ padding: 6 }}><Txt w={600} color={c.accentInk}>{t('resetOrder')}</Txt></Tap>}
    </Panel>
  )
}

function TypesPanel() {
  useStore()
  return (
    <>
      <Group>
        {typeIds().map((k) => (
          <PickRow key={k} icon={<HabitIcon icon={spriteOf(k)} size={20} />} label={kindLabel(k)} value={unitLabel(unitOf(k)) || t('noUnit')}>
            <TypeForm id={k} />
          </PickRow>
        ))}
      </Group>
      <Group>
        <PickRow label={t('newType')}><TypeForm /></PickRow>
      </Group>
    </>
  )
}

function NotifPanel({ data }: { data: AppData }) {
  const { c } = useTheme()
  const store = useStore()
  const [state, setState] = useNotifState()
  const on = state === 'granted' && data.settings.notifications !== false
  const next = on ? nextReminder(data) : null
  const toggle = async (v: boolean) => {
    store.setSettings({ notifications: v })
    // Turning them on the first time also asks the phone for permission.
    if (v && state !== 'granted') setState(await requestPermission())
  }
  return (
    <>
      <Group>
        <Tap onPress={() => void toggle(!on)}>
          <Row style={{ minHeight: 48, paddingHorizontal: 14 }}>
            <Txt style={{ flex: 1 }}>{t('notifications')}</Txt>
            <Toggle value={on} onChange={(v) => void toggle(v)} />
          </Row>
        </Tap>
      </Group>
      {state === 'denied' && <Hint style={{ marginHorizontal: 14, color: c.danger }}>{t('notifDenied')}</Hint>}
      {next && <Hint style={{ marginHorizontal: 14 }}>{t('nextReminder', { name: next.name, time: next.time })}</Hint>}
      <Hint style={{ marginHorizontal: 14 }}>{t('notifHint')}</Hint>
    </>
  )
}
