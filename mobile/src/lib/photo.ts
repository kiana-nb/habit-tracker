import { Alert } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import { t } from './i18n'
import { uid } from './store'

/**
 * Lets the user choose a photo and keeps a private copy of it; returns its URI, or null.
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
  const res = await picker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.7 })
  if (res.canceled || !res.assets.length) return null
  const dir = new Directory(Paths.document, 'photos')
  if (!dir.exists) dir.create()
  const copy = new File(dir, `${uid()}.jpg`)
  await new File(res.assets[0].uri).copy(copy)
  return copy.uri
}
