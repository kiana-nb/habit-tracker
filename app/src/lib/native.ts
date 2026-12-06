import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { StatusBar, Style } from '@capacitor/status-bar'
import { backOne } from './back'

/** True inside the Android app. */
export const isNative = Capacitor.isNativePlatform()

/** Light tap feedback, like a native toggle. `done` is a stronger pattern for completing something. */
export function haptic(kind: 'tap' | 'select' | 'done' = 'tap') {
  if (isNative) {
    if (kind === 'done') void Haptics.notification({ type: NotificationType.Success })
    else if (kind === 'select') void Haptics.selectionChanged()
    else void Haptics.impact({ style: ImpactStyle.Light })
    return
  }
  navigator.vibrate?.(kind === 'done' ? [12, 50, 18] : kind === 'select' ? 6 : 10)
}

/** Paints the system status bar to match the app background, with icons that stay readable. */
export function paintStatusBar(dark: boolean) {
  if (!isNative) return
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#161616' : '#f4f3ef')
  void StatusBar.setOverlaysWebView({ overlay: false })
  void StatusBar.setBackgroundColor({ color: bg })
  void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light })
}

/**
 * Android back button: closes the newest sheet or page, or returns to Today.
 * On Today with nothing open it sends the app to the background, as native apps do.
 */
export function initNativeBack() {
  if (!isNative) return
  void App.addListener('backButton', () => {
    if (!backOne()) void App.minimizeApp()
  })
}
