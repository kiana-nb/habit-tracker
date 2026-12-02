import { HABIT_LINE as HABIT_PX } from './ui-icons'

/**
 * Habit icons, stored on a habit as a string:
 * - "s:<name>"  hand-made pixel sprite in /px/<name>.png
 * - "i:<Name>"  line icon from HABIT_PX (older icon names are mapped below)
 * - anything else is an emoji
 */
/** Pixel sprites in picker groups. The key names an i18n label (grp + Key). */
export const HABIT_SPRITE_GROUPS: { key: string; names: string[] }[] = [
  { key: 'Basics', names: ['meditate', 'skincare', 'toothbrush', 'journal', 'laptop', 'water', 'run', 'book', 'dumbbell', 'sleep', 'apple', 'tea', 'pill', 'music', 'plant', 'sun'] },
  { key: 'Sport', names: ['swim', 'walk', 'bike', 'yoga', 'stretch', 'hike', 'jumprope', 'football', 'basketball', 'tennis', 'dance', 'stairs', 'boxing', 'climb', 'skate', 'kettlebell'] },
  { key: 'Care', names: ['shower', 'bath', 'shave', 'comb', 'floss', 'nails', 'shampoo', 'sunscreen', 'facemask', 'perfume', 'scale', 'eyemask', 'coldshower', 'checkup', 'shake', 'salad'] },
  { key: 'Home', names: ['bed', 'broom', 'vacuum', 'laundry', 'clothes', 'dishes', 'cook', 'groceries', 'trash', 'wateringcan', 'declutter', 'iron', 'spray', 'petbowl', 'leash', 'lunchbox'] },
  { key: 'Creative', names: ['paint', 'sketch', 'guitar', 'piano', 'mic', 'camera', 'pen', 'language', 'code', 'study', 'chess', 'puzzle', 'yarn', 'pottery', 'headphones', 'calligraphy'] },
  { key: 'Mind', names: ['tasbih', 'gratitude', 'call', 'friends', 'volunteer', 'piggybank', 'wallet', 'nophone', 'nosugar', 'nosmoke', 'nojunk', 'hourglass', 'breathe', 'alarm', 'planner', 'envelope'] },
  { key: 'Errands', names: ['cart', 'parcel', 'appointment', 'bill', 'bank', 'car', 'fuel', 'gift', 'cake', 'suitcase', 'ticket', 'keys', 'document', 'scissors', 'wrench', 'mailbox'] },
]

export const HABIT_SPRITES = HABIT_SPRITE_GROUPS.flatMap((g) => g.names)

export const HABIT_ICONS = HABIT_PX

/** Names from the previous icon set, so habits saved before the pixel theme still show a fitting icon. */
const LEGACY: Record<string, string> = {
  GlassWater: 'Mug', Droplet: 'Mug', Coffee: 'Mug', Footprints: 'Human', Bike: 'Human', Brain: 'Lightbulb',
  PenLine: 'Pencil', Sprout: 'Leaf', Flower2: 'Leaf', Salad: 'Apple', Pill: 'Heart', ShowerHead: 'Sparkles', Bath: 'Sparkles',
  PhoneOff: 'Phone', CigaretteOff: 'Fire', Wallet: 'Coins', Palette: 'Brush', Timer: 'Hourglass', Flame: 'Fire', GraduationCap: 'Laptop',
}

export const HABIT_EMOJIS = ['💧', '🏃', '📖', '🧘', '🪴', '📞', '💊', '🍎', '😴', '✍️', '🎸', '🧹', '🦷', '🚶', '💪', '🧠', '☕', '🌞', '🙏', '💰', '🎨', '🐾', '🚭', '📵']

export const iconId = (name: string) => `i:${name}`
export const spriteId = (name: string) => `s:${name}`

export function HabitIcon({ icon, size = 22 }: { icon: string; size?: number }) {
  if (icon.startsWith('s:')) {
    const s = Math.round(size * 1.35)
    return <img className="sprite" src={`/px/${icon.slice(2)}.png`} width={s} height={s} alt="" draggable={false} />
  }
  if (icon.startsWith('i:')) {
    const name = icon.slice(2)
    const Cmp = HABIT_PX[name] ?? HABIT_PX[LEGACY[name]] ?? HABIT_PX.Leaf
    return <Cmp size={size} strokeWidth={1.8} />
  }
  return <span style={{ fontSize: size * 0.95, lineHeight: 1 }}>{icon}</span>
}
