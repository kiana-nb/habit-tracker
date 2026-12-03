import { ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react-native'
import { isRtl, num, t, type TKey } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { Row, Tap, Txt } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { Group } from '../../ui/rows'
import { NAV_TABS, TAB_META, navTabs, routeOf } from '../../ui/nav'
import { SECTION_ICON, SECTION_TITLE, type SettingsSection } from '../../ui/settingsSections'

const APP_VERSION = '2.0.0'
const SETTINGS: SettingsSection[][] = [['appearance', 'language', 'notifications'], ['today', 'navbar', 'categories'], ['backup']]

/** One row leading to a page, with a tinted icon. */
function LinkRow({ I, k, onPress }: { I: LucideIcon; k: TKey; onPress: () => void }) {
  const { c } = useTheme()
  const Go = isRtl() ? ChevronLeft : ChevronRight
  return (
    <Tap onPress={onPress}>
      <Row gap={12} style={{ minHeight: 52, paddingHorizontal: 14 }}>
        <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><I size={17} color={c.accentInk} /></View>
        <Txt size={15.5} style={{ flex: 1 }}>{t(k)}</Txt>
        <Go size={17} color={c.faint} />
      </Row>
    </Tap>
  )
}

/** The pages that are not in the bottom bar, then the settings, each opening its own page. */
export default function More() {
  const { data } = useStore()
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const pinned = navTabs(data.settings.navTabs)
  const rest = NAV_TABS.filter((x) => !pinned.includes(x))

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 28, paddingHorizontal: 16, paddingBottom: 40 }}>
      <Txt w={700} size={30}>{t('moreTab')}</Txt>
      <Group>
        {rest.map((x) => {
          const { I, k } = TAB_META[routeOf(x)]
          return <LinkRow key={x} I={I} k={k} onPress={() => router.navigate(`/(tabs)/${routeOf(x)}` as never)} />
        })}
      </Group>
      <Txt w={700} size={13} color={c.muted} style={{ marginTop: 24, marginHorizontal: 14 }}>{t('settings')}</Txt>
      {SETTINGS.map((group, i) => (
        <Group key={i} style={i === 0 ? { marginTop: 8 } : undefined}>
          {group.map((s) => <LinkRow key={s} I={SECTION_ICON[s]} k={SECTION_TITLE[s]} onPress={() => router.push(`/settings/${s}` as never)} />)}
        </Group>
      ))}
      <Txt size={12} color={c.faint} style={{ textAlign: 'center', marginTop: 20 }}>{t('appTitle')} · v{num(APP_VERSION)}</Txt>
    </ScrollView>
  )
}
