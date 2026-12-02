import { I18nManager } from 'react-native'
import { reloadAppAsync } from 'expo'
import type { Lang } from './types'

/** Persian is laid out right-to-left by the native side, which needs a restart to switch. Returns true when reloading. */
export async function applyDirection(lang: Lang) {
  const rtl = lang === 'fa'
  if (I18nManager.isRTL === rtl) return false
  I18nManager.allowRTL(rtl)
  I18nManager.forceRTL(rtl)
  await reloadAppAsync('direction changed')
  return true
}
