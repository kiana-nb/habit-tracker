import { createContext, useContext, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import type { Theme } from '../lib/types'

/** iOS system greys and semantic colours, with the app's sage accent. */
const light = {
  bg: '#f2f2f7', card: '#ffffff', surface: '#efeff4', surface2: '#e5e5ea', ink: '#000000', ink2: '#3a3a3c', muted: '#86868b',
  faint: '#c4c4c7', line: 'rgba(60,60,67,0.10)', line2: 'rgba(60,60,67,0.18)', track: '#e5e5ea', accent: '#6f8f64', accentInk: '#4f6e46',
  accentSoft: '#e4eee0', onAccent: '#ffffff', danger: '#ff3b30', dangerSoft: '#ffe9e7', warm: '#e07800', scrim: 'rgba(0,0,0,0.3)',
}
const dark: typeof light = {
  bg: '#000000', card: '#1c1c1e', surface: '#2c2c2e', surface2: '#3a3a3c', ink: '#ffffff', ink2: '#e5e5ea', muted: '#98989f',
  faint: '#545458', line: 'rgba(84,84,88,0.35)', line2: 'rgba(84,84,88,0.65)', track: '#2c2c2e', accent: '#8fac82', accentInk: '#b3cba7',
  accentSoft: '#26331f', onAccent: '#ffffff', danger: '#ff453a', dangerSoft: '#3d1f1d', warm: '#ff9f0a', scrim: 'rgba(0,0,0,0.5)',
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
