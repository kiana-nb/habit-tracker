import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import { isRtl } from '../lib/i18n'
import { Tap, Txt } from './kit'
import { useTheme } from './theme'

/** A pushed page with a back button, a title and optional actions. */
export function Page({ title, actions, children, scroll = true, backLabel }: {
  title?: string; actions?: ReactNode; children: ReactNode; scroll?: boolean; backLabel?: string
}) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const Back = isRtl() ? ChevronRight : ChevronLeft
  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: insets.top + 12, paddingHorizontal: 10, paddingBottom: 8, backgroundColor: c.bg }}>
      <Tap onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, borderRadius: 20, overflow: 'hidden' }}>
        <Back size={26} color={c.accentInk} />
        {backLabel && <Txt w={600} color={c.accentInk}>{backLabel}</Txt>}
      </Tap>
      <Txt w={700} size={16} style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{title ?? ''}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', minWidth: 40, justifyContent: 'flex-end' }}>{actions}</View>
    </View>
  )
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {head}
      {scroll
        ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>{children}</ScrollView>
        : <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: insets.bottom }}>{children}</View>}
    </View>
  )
}

/** Underlined tabs inside a page. */
export function PageTabs<T extends string>({ value, onChange, tabs, color }: { value: T; onChange: (v: T) => void; tabs: { v: T; label: string; n?: number }[]; color?: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderColor: c.line, marginTop: 16, marginBottom: 12 }}>
      {tabs.map((x) => {
        const on = x.v === value
        return (
          <Tap key={x.v} onPress={() => onChange(x.v)} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 2, borderColor: on ? color ?? c.accent : 'transparent' }}>
            <Txt w={on ? 700 : 500} size={13.5} color={on ? c.ink : c.muted} numberOfLines={1}>{x.label}{x.n ? `  ${x.n}` : ''}</Txt>
          </Tap>
        )
      })}
    </View>
  )
}
