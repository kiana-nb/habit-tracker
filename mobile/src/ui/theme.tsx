import { createContext, useContext, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import type { Theme } from '../lib/types'

/** Colours from app/src/styles.css (sage accent, warm greys). */
const light = {
  bg: '#f5f5f3', card: '#ffffff', surface: '#f3f3f1', surface2: '#eaeae7', ink: '#37352f', ink2: '#4f4d47', muted: '#787774',
  faint: '#b4b4b0', line: 'rgba(55,53,47,0.09)', line2: 'rgba(55,53,47,0.16)', track: '#ebebea', accent: '#6f8f64', accentInk: '#4f6e46',
  accentSoft: '#e8efe3', onAccent: '#ffffff', danger: '#c9524a', dangerSoft: '#fbecea', warm: '#c9732f', scrim: 'rgba(15,15,15,0.35)',
}
const dark: typeof light = {
  bg: '#161616', card: '#212121', surface: '#2a2a2a', surface2: '#323232', ink: '#e6e6e5', ink2: '#cfcfcd', muted: '#9b9b9b',
  faint: '#5a5a5a', line: 'rgba(255,255,255,0.094)', line2: 'rgba(255,255,255,0.15)', track: '#333333', accent: '#8fac82', accentInk: '#b3cba7',
  accentSoft: '#2a3327', onAccent: '#10160e', danger: '#e57d74', dangerSoft: '#3a2422', warm: '#e3a675', scrim: 'rgba(0,0,0,0.6)',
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
