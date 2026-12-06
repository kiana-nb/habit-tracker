import { createContext, useContext, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import type { AccentName, Theme } from '../lib/types'

/** iOS system greys and semantic colours, with the app's sage accent. */
const light = {
  bg: '#f2f2f7', card: '#ffffff', surface: '#efeff4', surface2: '#e5e5ea', ink: '#000000', ink2: '#3a3a3c', muted: '#86868b',
  faint: '#c4c4c7', line: 'rgba(60,60,67,0.10)', line2: 'rgba(60,60,67,0.18)', track: '#e5e5ea', accent: '#6f8f64', accentInk: '#4f6e46',
  accentSoft: '#e4eee0', onAccent: '#ffffff', danger: '#ff3b30', dangerSoft: '#ffe9e7', warm: '#e07800', scrim: 'rgba(0,0,0,0.3)', knob: '#ffffff',
}
// Sage-tinted dark base; the theme overrides it with neutral greys (monoDark) so the main colour never tints the page.
const dark: typeof light = {
  bg: '#0e100e', card: '#232824', surface: '#30362f', surface2: '#3d453d', ink: '#f2f4f0', ink2: '#dee2db', muted: '#adb5ac',
  faint: '#737b73', line: 'rgba(231,234,229,0.13)', line2: 'rgba(231,234,229,0.26)', track: '#3a413a', accent: '#a6c796', accentInk: '#bcd3b0',
  accentSoft: '#33452d', onAccent: '#14200f', danger: '#ee8a80', dangerSoft: '#3b2724', warm: '#e6ab76', scrim: 'rgba(0,0,0,0.55)', knob: '#ffffff',
}
export type Colors = typeof light

type Tint = Pick<Colors, 'accent' | 'accentInk' | 'accentSoft' | 'onAccent'>
const tint = (accent: string, accentInk: string, accentSoft: string, onAccent = '#ffffff'): Tint => ({ accent, accentInk, accentSoft, onAccent })
/** Main colours the user can pick; sage is the default palette above. [light, dark] */
export const ACCENTS: Record<AccentName, [Tint, Tint]> = {
  sage: [tint('#6f8f64', '#4f6e46', '#e4eee0'), tint('#a6c796', '#bcd3b0', '#33452d', '#14200f')],
  blue: [tint('#3f7fd1', '#2762ab', '#e0ebfa'), tint('#8db8ee', '#a9caf2', '#243a56', '#0b1a2c')],
  teal: [tint('#2f8f8a', '#1f6f6b', '#dcefee'), tint('#82c9c5', '#a1d7d4', '#1f4240', '#08211f')],
  purple: [tint('#7d68b8', '#604b9c', '#ebe6f7'), tint('#b9a8e8', '#cabdee', '#37304f', '#191330')],
  pink: [tint('#c4648a', '#a2476c', '#f9e4ec'), tint('#eda5c0', '#f2bbd0', '#502c3a', '#2c0f1b')],
  orange: [tint('#c8743f', '#a2581f', '#f8e9de'), tint('#ecb08a', '#f1c3a6', '#503526', '#2b1607')],
  // No colour at all: the controls are drawn in the ink itself.
  mono: [tint('#1c1c1e', '#1c1c1e', '#e5e5ea'), tint('#ebebf0', '#ebebf0', '#3a3a3c', '#1c1c1e')],
}
// Dark mode is always neutral grey, whatever the main colour: no green cast on the page, and a darker switch knob on the white track.
const monoDark: Partial<Colors> = {
  bg: '#000000', card: '#1c1c1e', surface: '#2c2c2e', surface2: '#3a3a3c', ink: '#ffffff', ink2: '#e5e5ea', muted: '#98989f',
  faint: '#636366', line: 'rgba(84,84,88,0.45)', line2: 'rgba(84,84,88,0.8)', track: '#3a3a3c', knob: '#1c1c1e',
}
export const R = 12

const Ctx = createContext<{ c: Colors; dark: boolean }>({ c: light, dark: false })

/** The main colour in use, for places that colour things outside a component (a custom type's default tile). */
export let currentAccent = '#6f8f64'

export function ThemeProvider({ theme, accent, children }: { theme: Theme; accent?: AccentName; children: ReactNode }) {
  const sys = useColorScheme()
  const isDark = theme === 'dark' || (theme === 'system' && sys === 'dark')
  const c = { ...(isDark ? dark : light), ...(isDark ? monoDark : null), ...ACCENTS[accent ?? 'sage'][isDark ? 1 : 0] }
  currentAccent = c.accent
  return <Ctx.Provider value={{ c, dark: isDark }}>{children}</Ctx.Provider>
}

export const useTheme = () => useContext(Ctx)

/**
 * Inside a sheet the page is grey, so everything resting on it (rows, fields, option cards) is white,
 * the same layering as the screens. Dark mode already lifts surfaces above the sheet.
 */
export function SheetTheme({ children }: { children: ReactNode }) {
  const theme = useTheme()
  if (theme.dark) return <>{children}</>
  return <Ctx.Provider value={{ dark: false, c: { ...theme.c, surface: theme.c.card } }}>{children}</Ctx.Provider>
}
