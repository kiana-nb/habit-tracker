import { createContext, useContext, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import type { Theme } from '../lib/types'

/** iOS system greys and semantic colours, with the app's sage accent. */
const light = {
  bg: '#f2f2f7', card: '#ffffff', surface: '#efeff4', surface2: '#e5e5ea', ink: '#000000', ink2: '#3a3a3c', muted: '#86868b',
  faint: '#c4c4c7', line: 'rgba(60,60,67,0.10)', line2: 'rgba(60,60,67,0.18)', track: '#e5e5ea', accent: '#6f8f64', accentInk: '#4f6e46',
  accentSoft: '#e4eee0', onAccent: '#ffffff', danger: '#ff3b30', dangerSoft: '#ffe9e7', warm: '#e07800', scrim: 'rgba(0,0,0,0.3)',
}
// Near-black sage page with clearly lifted cards; off-white text avoids the glare of pure white.
const dark: typeof light = {
  bg: '#0e100e', card: '#232824', surface: '#30362f', surface2: '#3d453d', ink: '#f2f4f0', ink2: '#dee2db', muted: '#adb5ac',
  faint: '#737b73', line: 'rgba(231,234,229,0.13)', line2: 'rgba(231,234,229,0.26)', track: '#3a413a', accent: '#a6c796', accentInk: '#bcd3b0',
  accentSoft: '#33452d', onAccent: '#14200f', danger: '#ee8a80', dangerSoft: '#3b2724', warm: '#e6ab76', scrim: 'rgba(0,0,0,0.55)',
}
export type Colors = typeof light
export const R = 12

const Ctx = createContext<{ c: Colors; dark: boolean }>({ c: light, dark: false })

export function ThemeProvider({ theme, children }: { theme: Theme; children: ReactNode }) {
  const sys = useColorScheme()
  const isDark = theme === 'dark' || (theme === 'system' && sys === 'dark')
  return <Ctx.Provider value={{ c: isDark ? dark : light, dark: isDark }}>{children}</Ctx.Provider>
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
