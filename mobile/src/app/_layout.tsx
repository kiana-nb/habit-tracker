import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useEffect, useState, type ReactNode } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { useFonts, Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_700Bold } from '@expo-google-fonts/vazirmatn'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { applyDirection } from '../lib/direction'
import type { AppData } from '../lib/types'
import { setLang, t } from '../lib/i18n'
import { loadData, StoreProvider, useStore } from '../lib/store'
import { useReminderSchedule } from '../lib/notifications'
import { ThemeProvider, useTheme } from '../ui/theme'
import { SheetHost } from '../ui/Sheet'
import { AuthProvider, useAuth } from '../lib/auth'
import { SyncProvider } from '../lib/sync'
import { AccountPanel } from '../ui/AccountPanel'
import { Txt } from '../ui/kit'
import { Sidebar } from '../ui/Sidebar'
import { useDesktop } from '../ui/useDesktop'

/** On the web the app opens on the account page until someone signs in or chooses to go on without one. */
function AuthGate({ onGuest }: { onGuest: () => void }) {
  const { c } = useTheme()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
      <View style={{ width: '100%', maxWidth: 400, gap: 14 }}>
        <Txt w={700} size={28}>{t('appTitle')}</Txt>
        <Txt color={c.muted}>{t('account')}</Txt>
        <AccountPanel onGuest={onGuest} />
      </View>
    </ScrollView>
  )
}

void SplashScreen.preventAutoHideAsync()

function Themed({ children }: { children: ReactNode }) {
  const { data } = useStore()
  useReminderSchedule(data)
  return <ThemeProvider theme={data.settings.theme} accent={data.settings.accent}>{children}</ThemeProvider>
}

function Chrome() {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const auth = useAuth()
  const [guest, setGuest] = useState(false)
  useEffect(() => { void SystemUI.setBackgroundColorAsync(c.bg) }, [c.bg])
  const onWeb = Platform.OS === 'web'
  const desktop = useDesktop()
  if (onWeb && auth.configured && auth.loading) return null
  if (onWeb && auth.configured && !auth.session && !guest) return <AuthGate onGuest={() => setGuest(true)} />
  return (
    // The app stops above the system navigation bar, which just shows the page colour behind it.
    // Screens then see no bottom inset, so nothing pads for it twice.
    <View style={{ flex: 1, backgroundColor: c.bg, paddingBottom: insets.bottom }}>
    <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: 0 }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <BottomSheetModalProvider>
        <SheetHost>
          {/* Shrinks the screens above the keyboard; the scroll view then keeps the focused field in sight. */}
          <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
            {/* A wide browser window gets a side navigation and a roomy content column; a narrow one keeps the phone layout. */}
            <View style={{ flex: 1, flexDirection: 'row' }}>
              {desktop && <Sidebar />}
              <View style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ flex: 1, width: '100%', maxWidth: desktop ? 1040 : onWeb ? 760 : undefined }}>
                  <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: desktop ? 'none' : 'ios_from_right' }} />
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </SheetHost>
      </BottomSheetModalProvider>
    </SafeAreaInsetsContext.Provider>
    </View>
  )
}

export default function Root() {
  const [data, setData] = useState<AppData | null>(null)
  const [fonts] = useFonts({ Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_700Bold })
  useEffect(() => {
    void loadData().then(async (d) => {
      setLang(d.settings.lang)
      try { if (await applyDirection(d.settings.lang)) return } catch { /* keep the current direction */ }
      setData(d)
    })
  }, [])
  const ready = !!data && fonts
  useEffect(() => { if (ready) void SplashScreen.hideAsync() }, [ready])
  if (!ready) return null
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider initial={data}>
          <Themed><AuthProvider><SyncProvider><Chrome /></SyncProvider></AuthProvider></Themed>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
