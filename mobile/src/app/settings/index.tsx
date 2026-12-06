import { num, t } from '../../lib/i18n'
import { Txt } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { Group } from '../../ui/rows'
import { Page } from '../../ui/Page'
import { LinkRow } from '../../ui/LinkRow'
import { SECTION_ICON, SECTION_TITLE, type SettingsSection } from '../../ui/settingsSections'
import { router } from 'expo-router'

const APP_VERSION = '2.0.0'
const SETTINGS: SettingsSection[][] = [['account'], ['appearance', 'language', 'notifications'], ['today', 'navbar', 'categories', 'types'], ['backup']]

export default function SettingsIndex() {
  const { c } = useTheme()
  return (
    <Page title={t('settings')}>
      {SETTINGS.map((group, i) => (
        <Group key={i}>
          {group.map((s) => <LinkRow key={s} I={SECTION_ICON[s]} k={SECTION_TITLE[s]} onPress={() => router.push(`/settings/${s}` as never)} />)}
        </Group>
      ))}
      <Txt size={12} color={c.faint} style={{ textAlign: 'center', marginTop: 20 }}>{t('appTitle')} · v{num(APP_VERSION)}</Txt>
    </Page>
  )
}
