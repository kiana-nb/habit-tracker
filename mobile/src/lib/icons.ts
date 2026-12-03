/**
 * Habit icons, stored on a habit as a string:
 * - "s:<name>"  pixel sprite from assets/px/<name>.png
 * - "i:<Name>"  line icon (see ui/HabitIcon)
 * - anything else is an emoji
 */
export const HABIT_SPRITE_GROUPS: { key: string; names: string[] }[] = [
  { key: 'Basics', names: ['meditate', 'skincare', 'toothbrush', 'journal', 'laptop', 'water', 'run', 'book', 'dumbbell', 'sleep', 'apple', 'tea', 'pill', 'music', 'plant', 'sun', 'teacup'] },
  { key: 'Sport', names: ['swim', 'walk', 'bike', 'yoga', 'stretch', 'hike', 'jumprope', 'football', 'basketball', 'tennis', 'dance', 'stairs', 'boxing', 'climb', 'skate', 'kettlebell'] },
  { key: 'Care', names: ['shower', 'bath', 'shave', 'comb', 'floss', 'nails', 'shampoo', 'sunscreen', 'facemask', 'perfume', 'scale', 'eyemask', 'coldshower', 'checkup', 'shake', 'salad'] },
  { key: 'Home', names: ['bed', 'broom', 'vacuum', 'laundry', 'clothes', 'dishes', 'cook', 'groceries', 'trash', 'wateringcan', 'declutter', 'iron', 'spray', 'petbowl', 'leash', 'lunchbox'] },
  { key: 'Creative', names: ['paint', 'sketch', 'guitar', 'piano', 'mic', 'camera', 'pen', 'language', 'code', 'study', 'chess', 'puzzle', 'yarn', 'pottery', 'headphones', 'calligraphy'] },
  { key: 'Mind', names: ['tasbih', 'gratitude', 'call', 'friends', 'volunteer', 'piggybank', 'wallet', 'nophone', 'nosugar', 'nosmoke', 'nojunk', 'hourglass', 'breathe', 'alarm', 'planner', 'envelope'] },
  { key: 'Errands', names: ['cart', 'parcel', 'appointment', 'bill', 'bank', 'car', 'fuel', 'gift', 'cake', 'suitcase', 'ticket', 'keys', 'document', 'scissors', 'wrench', 'mailbox'] },
]

/** Profile pictures, offered only where an avatar is picked. The first one is a new user's. */
export const AVATAR_SPRITES = ['av-cat', 'av-girl', 'av-glasses', 'av-headphones', 'av-bunny', 'av-bear', 'av-fox', 'av-frog', 'av-panda']

export const HABIT_SPRITES = HABIT_SPRITE_GROUPS.flatMap((g) => g.names)

export const HABIT_EMOJIS = ['💧', '🏃', '📖', '🧘', '🪴', '📞', '💊', '🍎', '😴', '✍️', '🎸', '🧹', '🦷', '🚶', '💪', '🧠', '☕', '🌞', '🙏', '💰', '🎨', '🐾', '🚭', '📵']

export const iconId = (name: string) => `i:${name}`
export const spriteId = (name: string) => `s:${name}`
