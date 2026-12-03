import { useEffect, useState } from 'react'
import { Image, Keyboard, View } from 'react-native'
import { Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Plus } from 'lucide-react-native'
import { t } from '../../lib/i18n'
import { TAB_META as META, navTabs, routeOf, type Route } from '../../ui/nav'
import { toKey, today } from '../../lib/date'
import { useStore } from '../../lib/store'
import { useTheme } from '../../ui/theme'
import { Tap, Txt, haptic } from '../../ui/kit'
import { useOpenSheet } from '../../ui/Sheet'
import { getUi } from '../../ui/uiState'
import { AddChooser, ItemSheet, ReminderSheet } from '../../sheets'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TabBar({ state, navigateToTab }: any) {
  const store = useStore()
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const open = useOpenSheet()
  // The keyboard covers the tab bar, as on iOS, instead of pushing it up over the content.
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => { show.remove(); hide.remove() }
  }, [])
  const avatar = store.data.settings.profile?.avatar
  const current = state.routes[state.index].name as Route
  const pinned = navTabs(store.data.settings.navTabs).map(routeOf)
  // Expo Router hands a custom tab bar navigateToTab(key), not a navigation object.
  const go = (r: Route) => { haptic('select'); navigateToTab(state.routes.find((x: { name: string }) => x.name === r).key) }
  const onAdd = () => {
    haptic('tap')
    if (current === 'library') open(ItemSheet, {})
    else if (current === 'tasks') open(ReminderSheet, {})
    else open(AddChooser, { date: current === 'calendar' ? getUi().calDate : toKey(today()), categoryId: current === 'index' ? getUi().todayCat ?? undefined : undefined })
  }
  const items: (Route | 'add')[] = ['index', pinned[0], 'add', pinned[1], 'more']
  if (typing) return null
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderTopWidth: 0.5, borderColor: c.line, paddingBottom: insets.bottom, paddingTop: 6 }}>
      {items.map((id) => {
        if (id === 'add')
          return (
            <View key="add" style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.accent, overflow: 'hidden' }}>
                <Tap onPress={onAdd} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Plus size={26} color={c.onAccent} />
                </Tap>
              </View>
            </View>
          )
        const { I, k } = META[id]
        // More stays lit while one of its tabs is open.
        const on = current === id || (id === 'more' && current !== 'index' && !pinned.includes(current))
        const col = on ? c.accentInk : c.muted
        return (
          <Tap key={id} onPress={() => go(id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, gap: 3 }}>
            {id === 'more' && avatar
              ? <Image source={{ uri: avatar }} style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 1.5 : 0, borderColor: c.accent }} />
              : <I size={22} color={col} strokeWidth={on ? 2.2 : 1.8} />}
            <Txt size={10} w={on ? 700 : 500} color={col} numberOfLines={1} style={{ textAlign: 'center' }}>{t(k)}</Txt>
          </Tap>
        )
      })}
    </View>
  )
}

export default function TabsLayout() {
  const { c } = useTheme()
  return (
    <Tabs backBehavior="firstRoute" tabBar={(p) => <TabBar {...p} />}
      screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="library" />
      <Tabs.Screen name="tasks" />
      <Tabs.Screen name="more" />
    </Tabs>
  )
}
