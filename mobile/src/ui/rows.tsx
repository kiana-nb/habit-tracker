import { Children, Fragment, useState, type ReactNode } from 'react'
import { Keyboard, View, type TextInputProps, type ViewStyle, type StyleProp } from 'react-native'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react-native'
import { isRtl } from '../lib/i18n'
import { Field, Row, Tap, Txt, haptic } from './kit'
import { Sheet, SheetHead, useCloseSheet } from './Sheet'
import { useTheme } from './theme'

/** Background of rows and inputs inside a grouped sheet. */
export function useRowBg() {
  const { c, dark } = useTheme()
  return dark ? c.surface : c.card
}

/** The first, typed field of a grouped form. */
export function NameField({ style, ...p }: TextInputProps) {
  const bg = useRowBg()
  return <Field inSheet {...p} style={[{ marginTop: 8, backgroundColor: bg, borderWidth: 0 }, style]} />
}

/** A rounded group of form rows separated by hairlines, like an iOS settings list. */
export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const bg = useRowBg()
  return (
    <View style={[{ marginTop: 14, borderRadius: 12, backgroundColor: bg, overflow: 'hidden' }, style]}>
      {Children.toArray(children).map((child, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={{ height: 1, marginStart: 14, backgroundColor: c.line }} />}
          {child}
        </Fragment>
      ))}
    </View>
  )
}

/** The arrow at the end of every row that opens something. */
export function RowChevron() {
  const { c } = useTheme()
  const Chevron = isRtl() ? ChevronLeft : ChevronRight
  return <Chevron size={17} color={c.faint} />
}

const ROW = { minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, gap: 10 } as const

/** A form row showing the current value; tapping it opens the choices in a sheet on top of the form. */
export function PickRow({ icon, label, value, end, title, children }: {
  icon?: ReactNode; label: string; value?: string; end?: ReactNode; title?: string; children: ReactNode
}) {
  const { c } = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <View>
      <Tap onPress={() => { Keyboard.dismiss(); setOpen(true) }}>
        <Row style={ROW}>
          {icon}
          <Txt>{label}</Txt>
          <Row style={{ flex: 1, justifyContent: 'flex-end' }}>
            {!!value && <Txt color={c.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{value}</Txt>}
            {end}
          </Row>
          <RowChevron />
        </Row>
      </Tap>
      {open && (
        <Sheet onGone={() => setOpen(false)}>
          <SheetHead title={title ?? label} />
          {children}
        </Sheet>
      )}
    </View>
  )
}

/** One choice of a single-choice list; picking it closes the sheet unless `stay` is set. */
export function OptionRow({ label, sub, on, onPress, icon, stay }: {
  label: string; sub?: string; on: boolean; onPress: () => void; icon?: ReactNode; stay?: boolean
}) {
  const { c } = useTheme()
  const close = useCloseSheet()
  return (
    <Tap onPress={() => { haptic('select'); onPress(); if (!stay) close() }}>
      <Row style={ROW}>
        {icon}
        <View style={{ flex: 1 }}>
          <Txt>{label}</Txt>
          {!!sub && <Txt size={12} color={c.muted} numberOfLines={1}>{sub}</Txt>}
        </View>
        {on && <Check size={18} color={c.accentInk} strokeWidth={2.6} />}
      </Row>
    </Tap>
  )
}
