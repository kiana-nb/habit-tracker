import { Bell, Ellipsis, HardDrive, House, Languages, Moon, Shapes, Tags, UserRound, type LucideIcon } from 'lucide-react-native'
import type { TKey } from '../lib/i18n'

export type SettingsSection = 'account' | 'appearance' | 'language' | 'navbar' | 'today' | 'categories' | 'types' | 'notifications' | 'backup'
export const SECTION_TITLE: Record<SettingsSection, TKey> = {
  account: 'account', appearance: 'appearance', language: 'langCalendar', navbar: 'navBar', today: 'homeOrder', categories: 'categories', types: 'myTypes', notifications: 'notifications', backup: 'backup',
}
export const SECTION_ICON: Record<SettingsSection, LucideIcon> = {
  account: UserRound, appearance: Moon, language: Languages, navbar: Ellipsis, today: House, categories: Tags, types: Shapes, notifications: Bell, backup: HardDrive,
}
