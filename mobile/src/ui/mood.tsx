import { Annoyed, Frown, Laugh, Meh, Smile, type LucideIcon } from 'lucide-react-native'
import type { Mood } from '../lib/types'

/** Mood scale as line icons (no emoji), worst to best. */
export const MOODS: { v: Mood; I: LucideIcon; color: string }[] = [
  { v: 1, I: Frown, color: '#c9524a' }, { v: 2, I: Annoyed, color: '#d39b76' }, { v: 3, I: Meh, color: '#c9a85c' },
  { v: 4, I: Smile, color: '#8fae84' }, { v: 5, I: Laugh, color: '#6f8f64' },
]

export function MoodIcon({ m, size = 15 }: { m?: Mood; size?: number }) {
  const x = MOODS.find((y) => y.v === m)
  return x ? <x.I size={size} color={x.color} /> : null
}
