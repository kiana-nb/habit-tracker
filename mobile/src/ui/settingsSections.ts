import { Bell, Ellipsis, HardDrive, House, Languages, Moon, Tags, type LucideIcon } from 'lucide-react-native'
import type { TKey } from '../lib/i18n'

export type SettingsSection = 'appearance' | 'language' | 'navbar' | 'today' | 'categories' | 'notifications' | 'backup'
export const SECTION_TITLE: Record<SettingsSection, TKey> = {
  appearance: 'appearance', language: 'langCalendar', navbar: 'navBar', today: 'homeOrder', categories: 'categories', notifications: 'notifications', backup: 'backup',
}
export const SECTION_ICON: Record<SettingsSection, LucideIcon> = {
  appearance: Moon, language: Languages, navbar: Ellipsis, today: House, categories: Tags, notifications: Bell, backup: HardDrive,
}
