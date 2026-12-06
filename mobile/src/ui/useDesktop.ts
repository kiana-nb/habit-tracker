import { Platform, useWindowDimensions } from 'react-native'

/** Widest a window can be before the web app swaps the bottom tab bar for a side navigation. */
export const DESKTOP_MIN = 900

/** True in a wide browser window: the app then lays out as a desktop app, not a phone. */
export function useDesktop(): boolean {
  const { width } = useWindowDimensions()
  return Platform.OS === 'web' && width >= DESKTOP_MIN
}
