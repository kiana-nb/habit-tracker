import { Image } from 'react-native'
import { spriteId } from '../lib/icons'
import { HabitIcon } from './kit'

/** The profile picture: any icon or photo, in a circle of the given size. */
export function Avatar({ value, size }: { value?: string; size: number }) {
  const v = value ?? spriteId('tea')
  // Earlier builds stored a bare file URI.
  const uri = v.startsWith('p:') ? v.slice(2) : v.startsWith('file:') || v.startsWith('content:') ? v : undefined
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  return <HabitIcon icon={v} size={Math.round(size * 0.38)} />
}
