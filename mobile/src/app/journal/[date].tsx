import { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Pin, Trash2 } from 'lucide-react-native'
import type { Mood } from '../../lib/types'
import { fromKey, longDate } from '../../lib/date'
import { getLang, isRtl, num, t } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { Row, Tap, Txt, haptic } from '../../ui/kit'
import { useTheme } from '../../ui/theme'
import { Page } from '../../ui/Page'
import { MOODS } from '../../ui/mood'

/** Full page for writing one day's journal entry, like a notes app. Every change is saved right away. */
export default function JournalPage() {
  const { date } = useLocalSearchParams<{ date: string }>()
  const store = useStore()
  const { c } = useTheme()
  const entry = store.data.journal[date]
  const [text, setText] = useState(entry?.text ?? '')
  const [mood, setMood] = useState<Mood | undefined>(entry?.mood)
  const [confirmDel, setConfirmDel] = useState(false)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const write = (v: string) => { setText(v); store.saveJournal(date, { text: v }) }
  const pickMood = (m: Mood) => {
    const next = mood === m ? undefined : m
    haptic('select')
    setMood(next)
    store.saveJournal(date, { mood: next })
  }
  const del = entry && (confirmDel
    ? <Tap onPress={() => { store.clearJournal(date); router.back() }} style={{ padding: 8, borderRadius: 10, backgroundColor: c.dangerSoft, overflow: 'hidden' }}><Txt w={600} color={c.danger}>{t('deleteSure')}</Txt></Tap>
    : <Tap onPress={() => setConfirmDel(true)} style={{ padding: 9, borderRadius: 20, overflow: 'hidden' }}><Trash2 size={18} color={c.muted} /></Tap>)

  return (
    <Page scroll={false} backLabel={t('journalDone')} actions={
      <Row gap={2}>
        {entry && (
          <Tap accessibilityLabel={t('pinToProfile')} onPress={() => { haptic('select'); store.saveJournal(date, { pinned: !entry.pinned }) }} style={{ padding: 9 }}>
            <Pin size={18} color={entry.pinned ? c.accentInk : c.muted} fill={entry.pinned ? c.accentSoft : 'none'} />
          </Tap>
        )}
        {del}
      </Row>}>
      <Txt size={13} color={c.muted} style={{ marginTop: 6 }}>{longDate(fromKey(date), store.data.settings.calendar)}</Txt>
      <Row gap={10} style={{ marginTop: 12 }}>
        {MOODS.map((m) => (
          <Pressable key={m.v} onPress={() => pickMood(m.v)}
            style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: mood === m.v ? m.color + '30' : c.card, borderWidth: 1.5, borderColor: mood === m.v ? m.color : 'transparent' }}>
            <m.I size={24} color={mood === m.v ? m.color : c.muted} />
          </Pressable>
        ))}
      </Row>
      <TextInput multiline autoFocus value={text} onChangeText={write} placeholder={t('journalPh')} placeholderTextColor={c.faint}
        style={{ flex: 1, marginTop: 14, fontSize: 17, lineHeight: 28, color: c.ink, textAlignVertical: 'top', textAlign: isRtl() ? 'right' : 'left', fontFamily: getLang() === 'fa' ? 'Vazirmatn_400Regular' : undefined }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}>
        <Txt size={12} color={c.muted}>{t('journalWords', { n: num(words) })}</Txt>
        <Txt size={12} color={c.muted}>{t('journalSaved')}</Txt>
      </View>
    </Page>
  )
}
