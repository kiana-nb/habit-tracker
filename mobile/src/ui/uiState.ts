import { useSyncExternalStore } from 'react'
import { toKey, today } from '../lib/date'

/** Small UI state shared between tabs: the day picked in the calendar and the category filter on Today. */
type UiState = { calDate: string; todayCat: string | null }
let state: UiState = { calDate: toKey(today()), todayCat: null }
const subs = new Set<() => void>()

export function setUi(patch: Partial<UiState>) {
  state = { ...state, ...patch }
  subs.forEach((f) => f())
}

export function useUi() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)
}

export const getUi = () => state
