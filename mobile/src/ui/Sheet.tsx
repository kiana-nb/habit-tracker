import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { BackHandler, Dimensions, View, useWindowDimensions } from 'react-native'
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { X } from 'lucide-react-native'
import { SheetTheme, useTheme } from './theme'
import { EdgeCtx, FullCtx, Tap, Txt, useFullSheet } from './kit'
import { useDesktop } from './useDesktop'

/** Closes the sheet this component is rendered in (with its slide-down animation). */
const CloseCtx = createContext<() => void>(() => {})
export const useCloseSheet = () => useContext(CloseCtx)

/** Editors and pickers call this to take the whole height, like an iOS page sheet; short choices stay content-sized. */
export { useFullSheet }

/**
 * A native bottom sheet that opens on mount and calls onGone after it has slid away.
 * The Android back button closes the newest open sheet first.
 */
export function Sheet({ onGone, children }: { onGone: () => void; children: ReactNode }) {
  const ref = useRef<BottomSheetModal>(null)
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const [full, setFull] = useState(false)
  const desktop = useDesktop()
  const { width } = useWindowDimensions()
  useEffect(() => { ref.current?.present() }, [])
  const close = useCallback(() => ref.current?.dismiss(), [])
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true })
    return () => sub.remove()
  }, [close])
  const backdrop = useCallback((p: BottomSheetBackdropProps) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />, [])
  // Edge-to-edge never resizes the window, so the sheet has to move itself above the keyboard (adjustPan).
  return (
    <BottomSheetModal ref={ref} stackBehavior="push" onDismiss={onGone} backdropComponent={backdrop} enableDynamicSizing={!full} snapPoints={full ? ['100%'] : undefined}
      topInset={insets.top + 8} maxDynamicContentSize={Dimensions.get('window').height - insets.top - 8} keyboardBehavior="interactive" keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustPan"
      // On a wide window the sheet is a centred panel, not a strip across the screen.
      style={desktop ? { marginHorizontal: (width - 620) / 2 } : undefined}
      // The sheet only takes vertical drags, so sideways swipes (icon groups) reach the content.
      activeOffsetY={[-10, 10]} failOffsetX={[-15, 15]} backgroundStyle={{ backgroundColor: dark ? c.card : c.bg, borderRadius: 14 }}
      handleIndicatorStyle={{ backgroundColor: c.faint, width: 36, height: 5 }}>
      <FullCtx.Provider value={setFull}>
      <SheetTheme>
      <CloseCtx.Provider value={close}>
        <BottomSheetScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: insets.bottom + 18 }}>
          <EdgeCtx.Provider value={18}>{children}</EdgeCtx.Provider>
        </BottomSheetScrollView>
      </CloseCtx.Provider>
      </SheetTheme>
      </FullCtx.Provider>
    </BottomSheetModal>
  )
}

/** Title row of a sheet: close button, title, and an optional element at the end. */
export function SheetHead({ title, end }: { title: string; end?: ReactNode }) {
  const close = useCloseSheet()
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 6 }}>
      <Tap onPress={close} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2, overflow: 'hidden' }}>
        <X size={18} color={c.ink2} />
      </Tap>
      <Txt w={700} size={17} style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{title}</Txt>
      <View style={{ minWidth: 36, alignItems: 'flex-end' }}>{end}</View>
    </View>
  )
}

/* ----------------------------------------------------------- sheet host */

type Entry = { id: number; C: ComponentType<any>; props: object } // eslint-disable-line @typescript-eslint/no-explicit-any
type Open = <P extends object>(C: ComponentType<P>, props: P) => void
const HostCtx = createContext<Open>(() => {})

/** Opens any sheet component from anywhere: openSheet(HabitSheet, { habit }). */
export const useOpenSheet = () => useContext(HostCtx)

let nextId = 1
export function SheetHost({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Entry[]>([])
  const open = useCallback<Open>((C, props) => setList((l) => [...l, { id: nextId++, C, props }]), [])
  return (
    <HostCtx.Provider value={open}>
      {children}
      {list.map((e) => (
        <Sheet key={e.id} onGone={() => setList((l) => l.filter((x) => x.id !== e.id))}>
          <e.C {...e.props} />
        </Sheet>
      ))}
    </HostCtx.Provider>
  )
}
