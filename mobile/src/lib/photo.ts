import { Alert } from 'react-native'
import { t } from './i18n'

/**
 * Lets the user choose a photo; returns it as a small data URI (so it travels with the account to every device), or null.
 * The picker is a native module, so an older app build is told to update instead of crashing.
 */
export async function pickPhoto(aspect: [number, number]): Promise<string | null> {
  let picker: typeof import('expo-image-picker')
  try {
    picker = require('expo-image-picker')
  } catch {
    Alert.alert(t('photoNeedsUpdate'))
    return null
  }
  const res = await picker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.5, base64: true })
  const img = res.canceled ? undefined : res.assets[0]
  if (!img?.base64) return null
  return `data:image/jpeg;base64,${img.base64}`
}
