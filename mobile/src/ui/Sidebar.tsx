import { View } from 'react-native'
import { router, usePathname } from 'expo-router'
import { Plus } from 'lucide-react-native'
import { t } from '../lib/i18n'
import { TAB_META, type Route } from './nav'
import { toKey, today } from '../lib/date'
import { useAuth } from '../lib/auth'
import { useSync } from '../lib/sync'
import { Tap, Txt, haptic } from './kit'
import { useTheme } from './theme'
import { useOpenSheet } from './Sheet'
import { getUi } from './uiState'
import { AddChooser, ReminderSheet } from '../sheets'

const PATH: Record<Route, string> = { index: '/', calendar: '/calendar', tasks: '/tasks', more: '/more' }
const ORDER: Route[] = ['index', 'calendar', 'tasks', 'more']

function routeFor(path: string): Route | null {
  if (path === '/' || path === '/index') return 'index'
  const hit = ORDER.find((r) => r !== 'index' && path.startsWith(PATH[r]))
  if (hit) return hit
  return path.startsWith('/settings') ? 'more' : null
}

/** The desktop navigation: every tab always in view, with the add action on top. */
export function Sidebar() {
  const { c } = useTheme()
  const open = useOpenSheet()
  const path = usePathname()
  const { session } = useAuth()
  const sync = useSync()
  const current = routeFor(path)
  const onAdd = () => {
    haptic('tap')
    if (current === 'tasks') open(ReminderSheet, {})
    else open(AddChooser, { date: current === 'calendar' ? getUi().calDate : toKey(today()), categoryId: current === 'index' ? getUi().todayCat ?? undefined : undefined })
  }
  return (
    <View style={{ width: 248, paddingVertical: 22, paddingHorizontal: 14, gap: 6, backgroundColor: c.card, borderEndWidth: 0.5, borderColor: c.line }}>
      <Txt w={700} size={22} style={{ paddingHorizontal: 12, paddingBottom: 14 }}>{t('appTitle')}</Txt>
      <Tap accessibilityLabel={t('add')} onPress={onAdd}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, height: 44, borderRadius: 12, backgroundColor: c.accent, marginBottom: 10, overflow: 'hidden' }}>
        <Plus size={20} color={c.onAccent} />
        <Txt w={700} color={c.onAccent}>{t('add')}</Txt>
      </Tap>
      {ORDER.map((r) => {
        const { I, k } = TAB_META[r]
        const on = current === r
        const col = on ? c.accentInk : c.ink2
        return (
          <Tap key={r} accessibilityLabel={t(k)} accessibilityState={{ selected: on }} onPress={() => { haptic('select'); router.navigate(PATH[r] as never) }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, height: 44, borderRadius: 12, backgroundColor: on ? c.accentSoft : 'transparent', overflow: 'hidden' }}>
            <I size={22} color={col} filled={on} />
            <Txt w={on ? 700 : 500} color={col}>{t(k)}</Txt>
          </Tap>
        )
      })}
      <View style={{ flex: 1 }} />
      {session && (
        <View style={{ paddingHorizontal: 12, gap: 2 }}>
          <Txt size={12.5} color={c.muted} numberOfLines={1}>{session.user.email}</Txt>
          <Txt size={12} color={c.faint}>{sync.state === 'synced' ? t('syncDone') : sync.state === 'syncing' ? t('syncSyncing') : sync.state === 'offline' ? t('syncOffline') : sync.state === 'error' ? t('syncError') : ''}</Txt>
        </View>
      )}
    </View>
  )
}
