import { createContext, useContext, useEffect, useState, type ReactNode, Children, useRef, type ComponentRef } from 'react'
import {
  Animated, I18nManager, Platform, Image, Pressable, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { LinearGradient } from 'expo-linear-gradient'
import { BottomSheetTextInput } from '@gorhom/bottom-sheet'
import * as Haptics from 'expo-haptics'
import {
  Apple, Ban, Bed, BookOpen, Brush, Camera, Check, ChevronDown, Code, Coffee, Coins, Dumbbell, Flame, Footprints, Gamepad2, Gift,
  Globe, Heart, Hourglass, Languages, Laptop, Leaf, Lightbulb, Moon, Music, NotebookPen, Pencil, Phone, Plus, Smile, Sparkles,
  Sun, Target, TreePine, Trophy, X, Zap, type LucideIcon,
} from 'lucide-react-native'
import type { Category, Habit } from '../lib/types'
import { getLang, isRtl, num, t } from '../lib/i18n'
import { Swipe } from './Swipe'
import { isDue, restReason } from '../lib/date'
import { HABIT_EMOJIS, AVATAR_SPRITES, HABIT_SPRITE_GROUPS, iconId, spriteId } from '../lib/icons'
import { SPRITES } from '../lib/sprites'
import { pickPhoto } from '../lib/photo'
import { hapticsOn } from '../lib/hapticsSetting'
import { R, useTheme } from './theme'

/* ------------------------------------------------------------------ text */

type W = 400 | 500 | 600 | 700
const FA_FONT: Record<W, string> = { 400: 'Vazirmatn_400Regular', 500: 'Vazirmatn_500Medium', 600: 'Vazirmatn_700Bold', 700: 'Vazirmatn_700Bold' }

/**
 * Text alignment from the start edge. Android reads 'left' as the start of the layout direction (the right
 * edge once the app is RTL) and 'right' as its end, so 'right' is only needed when the language and the
 * native direction disagree. Every text and input uses this, never a hand-written left/right.
 */
export const startAlign = (): 'left' | 'right' => (Platform.OS === 'web' ? (isRtl() ? 'right' : 'left') : isRtl() === I18nManager.isRTL ? 'left' : 'right')

/** Text in Vazirmatn for Persian and the system font for English, weights up to 700. */
export function Txt({ w = 400, size = 15, color, style, ...rest }: TextProps & { w?: W; size?: number; color?: string }) {
  const { c } = useTheme()
  const fa = getLang() === 'fa'
  const font: TextStyle = fa ? { fontFamily: FA_FONT[w] } : { fontWeight: String(w) as TextStyle['fontWeight'] }
  return <Text {...rest} style={[{ fontSize: size, color: color ?? c.ink, textAlign: startAlign() }, font, style]} />
}

/** One line that fades out at its end instead of a hard cut or an ellipsis. */
export function FadeText({ bg, style, wrap, ...p }: Parameters<typeof Txt>[0] & { bg: string; wrap?: StyleProp<ViewStyle> }) {
  const rtl = isRtl()
  return (
    <View style={[{ overflow: 'hidden', flexShrink: 1 }, wrap]}>
      <Txt numberOfLines={1} ellipsizeMode="clip" {...p} style={style} />
      <LinearGradient pointerEvents="none" colors={[bg + '00', bg]} start={{ x: rtl ? 1 : 0, y: 0 }} end={{ x: rtl ? 0 : 1, y: 0 }}
        style={{ position: 'absolute', top: 0, bottom: 0, width: 22, end: 0 }} />
    </View>
  )
}

/* --------------------------------------------------------------- haptics */

export function haptic(kind: 'tap' | 'select' | 'done' = 'tap') {
  if (!hapticsOn()) return
  if (kind === 'done') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  else if (kind === 'select') void Haptics.selectionAsync()
  else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}

/* ------------------------------------------------------------- pressables */

/** Pressable with the iOS press feedback: the content dims, with no ripple. */
export function Tap({ style, ripple = true, ...p }: PressableProps & { style?: StyleProp<ViewStyle>; ripple?: boolean }) {
  return <Pressable {...p} style={({ pressed }) => [style, ripple && pressed && { opacity: 0.55 }]} />
}

/** iOS-style switch, since the platform one is Material on Android. */
export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme()
  const [x] = useState(() => new Animated.Value(value ? 1 : 0))
  useEffect(() => { Animated.spring(x, { toValue: value ? 1 : 0, useNativeDriver: true, bounciness: 4 }).start() }, [value, x])
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => { haptic('tap'); onChange(!value) }}
      style={{ width: 51, height: 31, borderRadius: 16, padding: 2, backgroundColor: value ? c.accent : c.surface2, direction: 'ltr' }}>
      <Animated.View style={{ width: 27, height: 27, borderRadius: 14, backgroundColor: value ? c.knob : '#fff', elevation: 2, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }} />
    </Pressable>
  )
}

export function Chip({ label, on, onPress, icon, color, style }: {
  label?: string; on?: boolean; onPress?: () => void; icon?: ReactNode; color?: string; style?: StyleProp<ViewStyle>
}) {
  const { c } = useTheme()
  const tint = color ?? c.accent
  return (
    <Tap onPress={onPress} style={[st.chip, { borderColor: on ? tint : c.line2, backgroundColor: on ? tint + '26' : c.card }, style]}>
      {icon}
      {label !== undefined && <Txt size={13.5} w={500} color={on ? (color ?? c.accentInk) : c.ink2}>{label}</Txt>}
    </Tap>
  )
}

/** Segmented control. */
export function Seg<T extends string>({ value, options, onChange, small }: {
  value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; small?: boolean
}) {
  const { c, dark } = useTheme()
  return (
    <View style={[st.seg, { backgroundColor: c.surface2 }]}>
      {options.map((o) => {
        const on = o.v === value
        return (
          <Pressable key={o.v} onPress={() => { haptic('select'); onChange(o.v) }}
            style={[st.segBtn, small && { paddingVertical: 5 }, on && { backgroundColor: dark ? '#586158' : '#ffffff', elevation: 1 }]}>
            <Txt size={small ? 12.5 : 13.5} w={on ? 600 : 500} color={on ? c.ink : c.muted} numberOfLines={1}>{o.label}</Txt>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { c } = useTheme()
  return (
    <View style={[st.stepper, { backgroundColor: c.surface2 }]}>
      <Tap style={st.stepBtn} onPress={() => onChange(Math.max(min, value - 1))}><Txt size={18} w={600}>−</Txt></Tap>
      <Txt w={700} style={{ minWidth: 28, textAlign: 'center' }}>{num(value)}</Txt>
      <Tap style={st.stepBtn} onPress={() => onChange(Math.min(max, value + 1))}><Txt size={18} w={600}>+</Txt></Tap>
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  return <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }, style]}>{children}</View>
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme()
  return <Txt size={12.5} w={600} color={c.muted} style={[{ marginTop: 16, marginBottom: 7 }, style]}>{children}</Txt>
}

export function Hint({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme()
  return <Txt size={12.5} color={c.muted} style={[{ marginTop: 6, lineHeight: 19 }, style]}>{children}</Txt>
}

/** Text field; inside a bottom sheet it uses the sheet's input so the keyboard pushes the sheet up. */
export function Field({ inSheet, style, multiline, ...p }: TextInputProps & { inSheet?: boolean }) {
  const { c } = useTheme()
  const Cmp = inSheet ? BottomSheetTextInput : TextInput
  const fa = getLang() === 'fa'
  return (
    <Cmp placeholderTextColor={c.faint} multiline={multiline} {...p}
      style={[st.field, { backgroundColor: c.surface, color: c.ink, borderColor: c.line, textAlign: startAlign() },
        fa && { fontFamily: FA_FONT[400] }, multiline && { minHeight: 80, textAlignVertical: 'top' }, style]} />
  )
}

export function SwitchRow({ icon, label, value, onChange }: { icon?: ReactNode; label: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme()
  return (
    <Tap onPress={() => onChange(!value)} style={[st.switchRow, { borderColor: c.line }]}>
      <Row style={{ flex: 1 }}>{icon}<Txt style={{ flexShrink: 1 }}>{label}</Txt></Row>
      <Toggle value={value} onChange={onChange} />
    </Tap>
  )
}

/** A collapsed row that opens less-used fields. */
export function Disclosure({ label, hint, lead, open, onToggle, children }: {
  label: string; hint?: string; lead?: ReactNode; open: boolean; onToggle: () => void; children: ReactNode
}) {
  const { c } = useTheme()
  return (
    <View style={{ marginTop: 14 }}>
      <Tap onPress={onToggle} style={[st.disc, { backgroundColor: c.surface, borderColor: c.line }]}>
        <Row style={{ flex: 1 }}>
          {lead}
          <Txt w={600}>{label}</Txt>
          {hint && !open && <Txt size={12.5} color={c.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{hint}</Txt>}
        </Row>
        <ChevronDown size={16} color={c.muted} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Tap>
      {open && <View style={{ paddingTop: 4 }}>{children}</View>}
    </View>
  )
}

/** Side padding of the surrounding sheet, so a scrolling chip row can run to its edges. */
export const EdgeCtx = createContext(0)

/** `show` keeps that chip of a scrolling row in view. */
export function Chips({ children, scroll, show }: { children: ReactNode; scroll?: boolean; show?: number }) {
  const edge = useContext(EdgeCtx)
  const ref = useRef<ComponentRef<typeof ScrollView>>(null)
  const at = useRef<number[]>([])
  useEffect(() => { if (show !== undefined) ref.current?.scrollTo({ x: Math.max(0, (at.current[show] ?? 0) - 60) }) }, [show])
  // The gesture-handler ScrollView scrolls sideways inside a bottom sheet; the React Native one does not on Android.
  return scroll
    ? <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -edge }} contentContainerStyle={{ gap: 7, paddingVertical: 2, paddingHorizontal: edge }}>
        {Children.map(children, (child, i) => child && <View onLayout={(e) => { at.current[i] = e.nativeEvent.layout.x }}>{child}</View>)}
      </ScrollView>
    : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{children}</View>
}

export function Btn({ label, onPress, kind = 'primary', icon, disabled, style }: {
  label: string; onPress: () => void; kind?: 'primary' | 'soft' | 'danger' | 'ghostDanger'; icon?: ReactNode; disabled?: boolean; style?: StyleProp<ViewStyle>
}) {
  const { c } = useTheme()
  const bg = kind === 'primary' ? c.accent : kind === 'danger' ? c.danger : kind === 'soft' ? c.surface2 : 'transparent'
  const fg = kind === 'primary' ? c.onAccent : kind === 'danger' ? '#fff' : kind === 'ghostDanger' ? c.danger : c.ink
  return (
    <Tap disabled={disabled} onPress={onPress} style={[st.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 }, style]}>
      {icon}<Txt w={600} color={fg}>{label}</Txt>
    </Tap>
  )
}

/* ------------------------------------------------------------------ icons */

/** Line icons offered for habits, stored as "i:<Key>". */
export const HABIT_LINE: Record<string, LucideIcon> = {
  Leaf, Tree: TreePine, Sun, Moon, Sparkles, Heart, Smile, BookOpen, Notebook: NotebookPen, Pencil, Laptop, Code, Languages,
  Lightbulb, Target, Hourglass, Zap, Fire: Flame, Trophy, Mug: Coffee, Apple, Bed, Human: Footprints, Dumbbell, Music, Camera,
  Brush, Phone, Coins, Gift, Gamepad: Gamepad2, Globe,
}

export function HabitIcon({ icon, size = 22, color }: { icon: string; size?: number; color?: string }) {
  const { c } = useTheme()
  // A picture of the user's own, stored like any other icon.
  // No icon: the colour alone.
  if (!icon) return <View style={{ width: size * 0.8, height: size * 0.8, borderRadius: size * 0.4, backgroundColor: color ?? c.accent }} />
  if (icon.startsWith('p:')) {
    const s = Math.round(size * 1.9)
    return <Image source={{ uri: icon.slice(2) }} style={{ width: s, height: s, borderRadius: s * 0.28 }} />
  }
  if (icon.startsWith('s:')) {
    const s = Math.round(size * 1.35)
    const src = SPRITES[icon.slice(2)] ?? SPRITES.plant
    return <Image source={src} resizeMode="contain" style={{ width: s, height: s }} />
  }
  if (icon.startsWith('i:')) {
    const Cmp = HABIT_LINE[icon.slice(2)] ?? Leaf
    return <Cmp size={size} strokeWidth={1.8} color={color ?? c.accent} />
  }
  return <Text style={{ fontSize: size * 0.9, lineHeight: size * 1.2 }}>{icon}</Text>
}

export function Badge({ habit, size = 44 }: { habit: Pick<Habit, 'icon' | 'color'>; size?: number }) {
  return (
    <View style={[st.badge, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: habit.color + '30' }]}>
      <HabitIcon icon={habit.icon} size={size * 0.48} color={habit.color} />
    </View>
  )
}

/** Coloured square tile holding any icon. */
export function Tile({ icon, color, size = 44 }: { icon: ReactNode; color: string; size?: number }) {
  return <View style={[st.badge, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: color + '30' }]}>{icon}</View>
}

/* ---------------------------------------------------------------- day cell */

/** One check-in cell: done, partial, missed, to do, a rest day, or not scheduled. */
export function DayCell({ habit, date, count, isToday, onTap, size = 34 }: {
  habit: Habit; date: Date; count: number; isToday: boolean; onTap: () => void; size?: number
}) {
  const { c } = useTheme()
  const target = habit.schedule.timesPerDay
  const due = isDue(habit, date)
  const box: ViewStyle = { width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center' }
  const ring: ViewStyle = isToday ? { borderWidth: 1.5, borderColor: c.line2 } : {}
  if (!due && count === 0) {
    if (restReason(habit, date))
      return <Pressable onPress={onTap} style={[box, { backgroundColor: c.surface }]}><Moon size={size * 0.38} color={c.faint} /></Pressable>
    return <View style={box}><Txt color={c.faint}>·</Txt></View>
  }
  const press = () => { haptic(count + 1 === target ? 'done' : 'tap'); onTap() }
  if (count >= target)
    return <Pressable onPress={press} style={[box, { backgroundColor: habit.color }]}><Check size={size * 0.47} strokeWidth={3} color="#fff" /></Pressable>
  if (count > 0)
    return (
      <Pressable onPress={press} style={[box, { backgroundColor: habit.color + '24', borderWidth: 1.5, borderColor: habit.color }]}>
        <Txt w={700} size={size * 0.4} color={habit.color} style={{ textAlign: 'center' }}>{num(count)}</Txt>
      </Pressable>
    )
  if (habit.unit && isToday)
    return <Pressable onPress={press} style={[box, { backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.line2 }]}><Plus size={size * 0.5} color={c.accentInk} /></Pressable>
  if (!isToday)
    return <Pressable onPress={press} style={[box, { backgroundColor: c.surface }]}><X size={size * 0.36} strokeWidth={2.5} color={c.faint} /></Pressable>
  return <Pressable onPress={press} style={[box, { backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.line2 }]} />
}

/* ------------------------------------------------------------- pickers */

export function CategoryPicker({ categories, value, onChange, onCreate }: {
  categories: Category[]; value?: string; onChange: (id: string | undefined) => void; onCreate: (name: string) => string
}) {
  const { c } = useTheme()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const create = () => {
    if (!name.trim()) return
    onChange(onCreate(name.trim()))
    setName('')
    setAdding(false)
  }
  return (
    <Chips>
      <Chip label={t('noCategory')} on={!value} onPress={() => onChange(undefined)} />
      {categories.map((x) => (
        <Chip key={x.id} label={x.name} on={value === x.id} onPress={() => onChange(x.id)} icon={<View style={[st.dot, { backgroundColor: x.color }]} />} />
      ))}
      {adding ? (
        <Row gap={6}>
          <Field inSheet autoFocus value={name} onChangeText={setName} placeholder={t('categoryPh')} onSubmitEditing={create}
            style={{ paddingVertical: 6, minWidth: 130 }} />
          <Chip on onPress={create} icon={<Check size={14} color={c.accentInk} />} />
          <Chip onPress={() => setAdding(false)} icon={<X size={14} color={c.muted} />} />
        </Row>
      ) : (
        <Chip label={t('newCategory')} onPress={() => setAdding(true)} icon={<Plus size={13} color={c.muted} />} />
      )}
    </Chips>
  )
}

/** A wrapping grid of square cells, stretched so each row fills the width exactly. */
export function FillGrid({ children, min = 46, gap = 7, style }: { children: (side: number) => ReactNode; min?: number; gap?: number; style?: StyleProp<ViewStyle> }) {
  const [width, setWidth] = useState(0)
  const cols = Math.max(1, Math.floor((width + gap) / (min + gap)))
  const side = width ? Math.floor((width - gap * (cols - 1)) / cols) : min
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap }, style]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {children(side)}
    </View>
  )
}

type IconTab = 'pixel' | 'icons' | 'emojis' | 'photo'
const tabOf = (icon?: string): IconTab => (!icon || icon.startsWith('s:') ? 'pixel' : icon.startsWith('i:') ? 'icons' : icon.startsWith('p:') ? 'photo' : 'emojis')

/** Lets content ask its sheet to take the whole height. */
export const FullCtx = createContext<(full: boolean) => void>(() => {})
export function useFullSheet() {
  const set = useContext(FullCtx)
  useEffect(() => { set(true) }, [set])
}

/** Icon chooser shared by habits, tasks and library items: pixel sprites (by group), line icons or emoji. */
export function IconPicker({ value, onChange, color, allowNone, avatars }: {
  value?: string; onChange: (icon: string | undefined) => void; color?: string; allowNone?: boolean; avatars?: boolean
}) {
  useFullSheet()
  const { c } = useTheme()
  const [tab, setTab] = useState<IconTab>(tabOf(value))
  const base = allowNone ? [...HABIT_SPRITE_GROUPS].sort((a, b) => Number(b.key === 'Errands') - Number(a.key === 'Errands')) : HABIT_SPRITE_GROUPS
  const groups = avatars ? [{ key: 'Avatars', names: AVATAR_SPRITES }, ...base] : base
  const [group, setGroup] = useState(() => Math.max(0, groups.findIndex((g) => value && g.names.includes(value.slice(2)))))
  const tint = color ?? c.accent
  const cell = (i: string | undefined, side: number, child: ReactNode) => {
    const on = value === i
    return (
      <Pressable key={i ?? 'none'} onPress={() => { haptic('select'); onChange(i) }}
        style={[st.iconCell, { width: side, height: side, backgroundColor: on ? tint + '40' : c.surface, borderColor: on ? tint : 'transparent' }]}>
        {child}
      </Pressable>
    )
  }
  // Swiping the grid walks every page in order: each pixel group, then line icons, then emojis.
  const rest: IconTab[] = ['icons', 'emojis', 'photo']
  const page = tab === 'pixel' ? group : groups.length + rest.indexOf(tab)
  const show = (next: number) => {
    if (next < groups.length) { setTab('pixel'); setGroup(next) } else setTab(rest[next - groups.length])
  }
  return (
    <View>
      <Row style={{ justifyContent: 'space-between', marginTop: 12, marginBottom: 8 }}>
        <Txt size={12.5} w={600} color={c.muted}>{t('icon')}</Txt>
        <View style={{ width: 260 }}>
          <Seg small value={tab} onChange={setTab} options={[{ v: 'pixel', label: t('pixelArt') }, { v: 'icons', label: t('icons') }, { v: 'emojis', label: t('emojis') }, { v: 'photo', label: t('photo') }]} />
        </View>
      </Row>
      {tab === 'pixel' && (
        <View style={{ marginBottom: 8 }}>
          <Chips scroll show={group + (allowNone ? 1 : 0)}>
            {allowNone && <Chip label={t('noIcon')} on={!value} onPress={() => onChange(undefined)} icon={<Ban size={13} color={c.muted} />} />}
            {groups.map((g, gi) => <Chip key={g.key} label={t(('grp' + g.key) as Parameters<typeof t>[0])} on={gi === group} onPress={() => setGroup(gi)} />)}
          </Chips>
        </View>
      )}
      <Swipe page={page} min={0} max={groups.length + rest.length - 1} onPage={show} render={(n) => {
      const tab: IconTab = n < groups.length ? 'pixel' : rest[n - groups.length]
      const list = tab === 'pixel' ? groups[n].names.map(spriteId) : tab === 'icons' ? Object.keys(HABIT_LINE).map(iconId) : HABIT_EMOJIS
      return tab === 'photo' ? (
        <View style={{ alignItems: 'center', gap: 12, paddingVertical: 12 }}>
          {value?.startsWith('p:') && <Image source={{ uri: value.slice(2) }} style={{ width: 96, height: 96, borderRadius: 24 }} />}
          <Btn kind="soft" label={t('choosePhoto')} onPress={() => void pickPhoto([1, 1]).then((u) => u && onChange('p:' + u))} />
        </View>
      ) : (
      <FillGrid>
        {(side) => (
          <>
            {allowNone && tab !== 'pixel' && cell(undefined, side, <Ban size={18} color={c.muted} />)}
            {list.map((i) => cell(i, side, <HabitIcon icon={i} size={Math.round(side * 0.48)} color={tint} />))}
          </>
        )}
      </FillGrid>
      )
      }} />
    </View>
  )
}

export const st = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, overflow: 'hidden' },
  seg: { flexDirection: 'row', borderRadius: 9, padding: 2 },
  segBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 4, borderRadius: 7 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, overflow: 'hidden' },
  stepBtn: { width: 36, height: 34, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: R, overflow: 'hidden' },
  field: { borderRadius: 10, paddingHorizontal: 13, paddingVertical: 11, fontSize: 15.5 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, marginTop: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  disc: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, overflow: 'hidden' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, overflow: 'hidden' },
  badge: { alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  iconCell: { borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
})
