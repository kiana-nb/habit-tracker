import { useState } from 'react'
import { View } from 'react-native'
import { t } from '../lib/i18n'
import { Tap, Txt, haptic } from './kit'
import { Sheet, useCloseSheet } from './Sheet'
import { useTheme } from './theme'

type Ask = { title: string; message?: string; action?: string; onConfirm: () => void }

/** The iOS action sheet: what will happen, the destructive choice, then Cancel on its own. */
function ActionList({ title, message, action, onConfirm }: Ask) {
  const { c } = useTheme()
  const close = useCloseSheet()
  const button = (label: string, color: string, weight: 400 | 700, onPress: () => void) => (
    <Tap onPress={onPress} style={{ minHeight: 54, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={17} w={weight} color={color}>{label}</Txt>
    </Tap>
  )
  const box = { borderRadius: 14, backgroundColor: c.surface, overflow: 'hidden' as const }
  return (
    <View style={{ gap: 8 }}>
      <View style={box}>
        <View style={{ paddingVertical: 12, paddingHorizontal: 16, gap: 3, borderBottomWidth: 0.5, borderColor: c.line }}>
          <Txt w={700} size={14} numberOfLines={2} style={{ textAlign: 'center' }}>{title}</Txt>
          {!!message && <Txt size={12.5} color={c.muted} style={{ textAlign: 'center' }}>{message}</Txt>}
        </View>
        {button(action ?? t('swipeDelete'), c.danger, 400, () => { haptic('done'); close(); onConfirm() })}
      </View>
      <View style={box}>{button(t('cancel'), c.accentInk, 700, close)}</View>
    </View>
  )
}

/**
 * Asks before something destructive. Render the returned element anywhere in the caller; it works inside
 * sheets too, where the global sheet opener is not available.
 */
export function useConfirm() {
  const [ask, setAsk] = useState<Ask | null>(null)
  const element = ask && <Sheet onGone={() => setAsk(null)}><ActionList {...ask} /></Sheet>
  return [setAsk, element] as const
}

export type MenuAction = { label: string; danger?: boolean; stay?: boolean; onPress: () => void }
type Menu = { title: string; actions: MenuAction[] }

function MenuList({ title, actions }: Menu) {
  const { c } = useTheme()
  const close = useCloseSheet()
  const box = { borderRadius: 14, backgroundColor: c.surface, overflow: 'hidden' as const }
  const row = (label: string, color: string, weight: 400 | 700, onPress: () => void, line?: boolean) => (
    <Tap key={label} onPress={onPress} style={{ minHeight: 54, alignItems: 'center', justifyContent: 'center', borderTopWidth: line ? 0.5 : 0, borderColor: c.line }}>
      <Txt size={17} w={weight} color={color}>{label}</Txt>
    </Tap>
  )
  return (
    <View style={{ gap: 8 }}>
      <View style={box}>
        <View style={{ paddingVertical: 12, paddingHorizontal: 16 }}><Txt w={700} size={14} numberOfLines={1} style={{ textAlign: 'center' }}>{title}</Txt></View>
        {actions.map((a) => row(a.label, a.danger ? c.danger : c.accentInk, 400, () => { haptic('select'); if (!a.stay) close(); a.onPress() }, true))}
      </View>
      <View style={box}>{row(t('cancel'), c.accentInk, 700, close)}</View>
    </View>
  )
}

/** The long-press menu of a card or tile: edit, move, delete. */
export function useMenu() {
  const [menu, setMenu] = useState<Menu | null>(null)
  const element = menu && <Sheet onGone={() => setMenu(null)}><MenuList {...menu} /></Sheet>
  return [setMenu, element] as const
}
