import { CircleUserRound } from 'lucide-react-native'
import type { ComponentType } from 'react'
import { NavCalendarIcon, NavTasksIcon, NavTodayIcon, type NavIconProps } from './navIcons'
import type { NavTab } from '../lib/types'
import type { TKey } from '../lib/i18n'

export type Route = 'index' | 'calendar' | 'tasks' | 'more'
export const TAB_META: Record<Route, { I: ComponentType<NavIconProps>; k: TKey }> = {
  index: { I: NavTodayIcon, k: 'today' }, calendar: { I: NavCalendarIcon, k: 'calTab' },
  tasks: { I: NavTasksIcon, k: 'remTab' }, more: { I: CircleUserRound as ComponentType<NavIconProps>, k: 'meTab' },
}
export const NAV_TABS: NavTab[] = ['calendar', 'reminders']
export const routeOf = (x: NavTab): Route => (x === 'calendar' ? 'calendar' : 'tasks')

/** The two pinned tabs, always two distinct known ones. */
export function navTabs(saved?: NavTab[]): [NavTab, NavTab] {
  const ok = (saved ?? []).filter((x, i, a) => NAV_TABS.includes(x) && a.indexOf(x) === i)
  const out = [...ok, ...(['calendar', 'reminders'] as NavTab[]).filter((x) => !ok.includes(x)), ...NAV_TABS].filter((x, i, a) => a.indexOf(x) === i)
  return [out[0], out[1]]
}

import type { HomeSection } from '../lib/types'
export const HOME_SECTIONS: HomeSection[] = ['habits', 'journal', 'continue', 'tasks']
/** Saved section order, with any section it does not mention appended in the default order. */
export function homeOrder(saved?: HomeSection[]): HomeSection[] {
  const known = (saved ?? []).filter((x, i, a) => HOME_SECTIONS.includes(x) && a.indexOf(x) === i)
  return [...known, ...HOME_SECTIONS.filter((x) => !known.includes(x))]
}
