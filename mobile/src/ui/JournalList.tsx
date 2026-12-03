import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { CalendarDays } from 'lucide-react-native'
import { fromKey, longDate, toKey, today } from '../lib/date'
import { t } from '../lib/i18n'
import { plain } from '../lib/richtext'
import { useStore } from '../lib/store'
import { Card, Field, HabitIcon, Hint, Row, Tap, Txt } from './kit'
import { CoverImage } from './Cover'
import { DatePicker } from './DatePicker'
import { MoodIcon } from './mood'
import { useTheme } from './theme'

/** Every journal entry, newest first, with search and a calendar to jump to (or write) any day. */
export function JournalList() {
  const { data } = useStore()
  const { c } = useTheme()
  const cal = data.settings.calendar
  const [q, setQ] = useState('')
  const [picking, setPicking] = useState(false)
  const query = q.trim().toLowerCase()
  const entries = Object.entries(data.journal)
    .map(([key, e]) => ({ key, mood: e.mood, cover: e.cover, icon: e.icon, text: plain(e.text).trim(), date: longDate(fromKey(key), cal) }))
    .filter((e) => !query || e.text.toLowerCase().includes(query) || e.date.toLowerCase().includes(query))
    .sort((a, b) => b.key.localeCompare(a.key))
  const open = (key: string) => router.push(`/journal/${key}`)
  return (
    <View style={{ paddingHorizontal: 16, gap: 8 }}>
      <Row gap={8}>
        <Field value={q} onChangeText={setQ} placeholder={t('journalSearch')} style={{ flex: 1, backgroundColor: c.card }} />
        <Tap accessibilityLabel={t('pickDate')} onPress={() => setPicking(!picking)} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: picking ? c.accentSoft : c.card, overflow: 'hidden' }}>
          <CalendarDays size={19} color={picking ? c.accentInk : c.ink2} />
        </Tap>
      </Row>
      {picking && <DatePicker value={toKey(today())} cal={cal} maxDate={toKey(today())} marks={new Set(Object.keys(data.journal))} onChange={(k) => { setPicking(false); open(k) }} />}
      {!entries.length && <Hint style={{ textAlign: 'center', padding: 16 }}>{query ? t('libNoMatch') : t('journalEmpty')}</Hint>}
      {entries.map((e) => (
        <Card key={e.key}>
          <Tap onPress={() => open(e.key)}>
            {!!e.cover && <View style={{ height: 96 }}><CoverImage value={e.cover} /></View>}
            <Row gap={12} style={{ padding: 12, alignItems: 'flex-start' }}>
              {!!e.icon && <HabitIcon icon={e.icon} size={30} />}
              <View style={{ flex: 1, gap: 4 }}>
                <Row gap={6}><Txt w={700} size={13} style={{ flexShrink: 1 }}>{e.date}</Txt><MoodIcon m={e.mood} /></Row>
                {!!e.text && <Txt size={14} color={c.ink2} numberOfLines={3}>{e.text}</Txt>}
              </View>
            </Row>
          </Tap>
        </Card>
      ))}
    </View>
  )
}
