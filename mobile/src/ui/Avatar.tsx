import { Image } from 'react-native'
import { AVATAR_SPRITES, spriteId } from '../lib/icons'
import { HabitIcon } from './kit'

export const DEFAULT_AVATAR = spriteId(AVATAR_SPRITES[0])

const photoUri = (v?: string) => (!v ? undefined : v.startsWith('p:') ? v.slice(2) : v.startsWith('file:') || v.startsWith('content:') ? v : undefined)
export const isPhoto = (v?: string) => !!photoUri(v)

/** The profile picture: a photo fills a circle of `size`; an icon is drawn `icon` points wide, with no circle. */
export function Avatar({ value, size, icon = size }: { value?: string; size: number; icon?: number }) {
  const v = value ?? DEFAULT_AVATAR
  // Earlier builds stored a bare file URI.
  const uri = photoUri(v)
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  // Sprites are drawn 1.35 times their nominal size.
  return <HabitIcon icon={v} size={Math.round(v.startsWith('s:') ? icon / 1.35 : icon * 0.75)} />
}
