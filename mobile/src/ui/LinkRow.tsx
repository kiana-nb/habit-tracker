import { View } from 'react-native'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react-native'
import { isRtl, t, type TKey } from '../lib/i18n'
import { Row, Tap, Txt } from './kit'
import { useTheme } from './theme'

/** One row leading to a page, with a tinted icon. */
export function LinkRow({ I, k, onPress }: { I: LucideIcon; k: TKey; onPress: () => void }) {
  const { c } = useTheme()
  const Go = isRtl() ? ChevronLeft : ChevronRight
  return (
    <Tap onPress={onPress}>
      <Row gap={12} style={{ minHeight: 52, paddingHorizontal: 14 }}>
        <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><I size={17} color={c.accentInk} /></View>
        <Txt size={15.5} style={{ flex: 1 }}>{t(k)}</Txt>
        <Go size={17} color={c.faint} />
      </Row>
    </Tap>
  )
}

