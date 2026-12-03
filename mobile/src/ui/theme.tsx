import { createContext, useContext, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import type { Theme } from '../lib/types'

/** iOS system greys and semantic colours, with the app's sage accent. */
const light = {
  bg: '#f2f2f7', card: '#ffffff', surface: '#efeff4', surface2: '#e5e5ea', ink: '#000000', ink2: '#3a3a3c', muted: '#86868b',
  faint: '#c4c4c7', line: 'rgba(60,60,67,0.10)', line2: 'rgba(60,60,67,0.18)', track: '#e5e5ea', accent: '#6f8f64', accentInk: '#4f6e46',
  accentSoft: '#e4eee0', onAccent: '#ffffff', danger: '#ff3b30', dangerSoft: '#ffe9e7', warm: '#e07800', scrim: 'rgba(0,0,0,0.3)',
}
// Softer than iOS black: a deep sage-grey page, clearly lifted cards and off-white text, to avoid glare.
const dark: typeof light = {
  bg: '#151816', card: '#202421', surface: '#2a2f2b', surface2: '#353b36', ink: '#e7eae5', ink2: '#cdd2cb', muted: '#9ca49c',
  faint: '#626a63', line: 'rgba(231,234,229,0.08)', line2: 'rgba(231,234,229,0.16)', track: '#323833', accent: '#9dba8f', accentInk: '#bcd3b0',
  accentSoft: '#2d3a29', onAccent: '#14200f', danger: '#ee8a80', dangerSoft: '#3b2724', warm: '#e6ab76', scrim: 'rgba(0,0,0,0.55)',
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
