import { KeyboardAvoidingView, View } from 'react-native'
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
import { setLang } from '../lib/i18n'
import { loadData, StoreProvider, useStore } from '../lib/store'
import { useReminderSchedule } from '../lib/notifications'
import { ThemeProvider, useTheme } from '../ui/theme'
import { SheetHost } from '../ui/Sheet'

void SplashScreen.preventAutoHideAsync()

function Themed({ children }: { children: ReactNode }) {
  const { data } = useStore()
  useReminderSchedule(data)
  return <ThemeProvider theme={data.settings.theme} accent={data.settings.accent}>{children}</ThemeProvider>
}

function Chrome() {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  useEffect(() => { void SystemUI.setBackgroundColorAsync(c.bg) }, [c.bg])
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
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'ios_from_right' }} />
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
          <Themed><Chrome /></Themed>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
