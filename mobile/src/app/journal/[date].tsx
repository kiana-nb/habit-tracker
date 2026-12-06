import { useState } from 'react'
import { Linking, Pressable, Text, TextInput, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Bold, Code, ExternalLink, Italic, Link as LinkIcon, Image as ImageIcon, Pin, Smile, Trash2 } from 'lucide-react-native'
import type { Mood } from '../../lib/types'
import { fromKey, longDate } from '../../lib/date'
import { getLang, isRtl, num, t } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { Btn, Field, HabitIcon, IconPicker, Row, Tap, Txt, haptic, startAlign } from '../../ui/kit'
import { addLink, pieces, toggleMark } from '../../lib/richtext'
import { Sheet, SheetHead, useCloseSheet, useFullSheet } from '../../ui/Sheet'
import { CoverImage } from '../../ui/Cover'
import { CoverPicker } from '../../sheets'
import { useConfirm } from '../../ui/Confirm'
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
  const [ask, confirmSheet] = useConfirm()
  const [sel, setSel] = useState({ start: 0, end: 0 })
  const [linking, setLinking] = useState<{ start: number; end: number } | null>(null)
  const [url, setUrl] = useState('')
  const [pick, setPick] = useState<'cover' | 'icon' | null>(null)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const write = (v: string) => { setText(v); store.saveJournal(date, { text: v }) }
  const pickMood = (m: Mood) => {
    const next = mood === m ? undefined : m
    haptic('select')
    setMood(next)
    store.saveJournal(date, { mood: next })
  }
  const del = entry && <Tap onPress={() => ask({ title: t('swipeDelete'), message: t('swipeWarn'), onConfirm: () => { store.clearJournal(date); router.back() } })} style={{ padding: 9, borderRadius: 20, overflow: 'hidden' }}><Trash2 size={18} color={c.muted} /></Tap>

  const bold = getLang() === 'fa' ? { fontFamily: 'Vazirmatn_700Bold' } : { fontWeight: '700' as const }
  const styles = { bold, italic: { fontStyle: 'italic' as const }, mono: { fontFamily: 'monospace', backgroundColor: c.surface2 }, link: { color: c.accentInk, textDecorationLine: 'underline' as const } }
  const tool = { width: 46, height: 38, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: c.card, overflow: 'hidden' as const }

  // Pinned over the keyboard; everything else scrolls, so the writing can have the whole screen.
  const footer = (
    <View>
      {sel.end > sel.start && (
        <Row gap={8} style={{ justifyContent: 'center', paddingBottom: 2 }}>
          {([['bold', Bold], ['italic', Italic], ['mono', Code]] as const).map(([mark, I]) => (
            <Tap key={mark} accessibilityLabel={mark} onPress={() => { haptic('select'); write(toggleMark(text, sel.start, sel.end, mark)); setSel({ start: 0, end: 0 }) }} style={tool}><I size={19} color={c.ink} /></Tap>
          ))}
          <Tap accessibilityLabel={t('fmtLink')} onPress={() => { setUrl(''); setLinking(sel) }} style={tool}><LinkIcon size={19} color={c.ink} /></Tap>
        </Row>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 }}>
        <Txt size={12} color={c.muted}>{t('journalWords', { n: num(words) })}</Txt>
        <Txt size={12} color={c.muted}>{t('journalSaved')}</Txt>
      </View>
    </View>
  )

  return (
    <Page footer={footer} backLabel={t('journalDone')} actions={
      <Row gap={2}>
        {entry && (
          <Tap accessibilityLabel={t('pinToProfile')} onPress={() => { haptic('select'); store.saveJournal(date, { pinned: !entry.pinned }) }} style={{ padding: 9 }}>
            <Pin size={18} color={entry.pinned ? c.accentInk : c.muted} fill={entry.pinned ? c.accentSoft : 'none'} />
          </Tap>
        )}
        {del}
      </Row>}>
      {!!entry?.cover && (
        <Tap onPress={() => setPick('cover')} style={{ height: 130, borderRadius: 16, overflow: 'hidden' }}><CoverImage value={entry.cover} /></Tap>
      )}
      <Row gap={10} style={{ marginTop: 8 }}>
        {!!entry?.icon && <Tap onPress={() => setPick('icon')}><HabitIcon icon={entry.icon} size={30} /></Tap>}
        <Txt size={13} color={c.muted} style={{ flex: 1 }}>{longDate(fromKey(date), store.data.settings.calendar)}</Txt>
        <Tap accessibilityLabel={t('icon')} onPress={() => setPick('icon')} style={{ padding: 7 }}><Smile size={18} color={c.muted} /></Tap>
        <Tap accessibilityLabel={t('cover')} onPress={() => setPick('cover')} style={{ padding: 7 }}><ImageIcon size={18} color={c.muted} /></Tap>
      </Row>
      {pick && (
        <Sheet onGone={() => setPick(null)}>
          <LookSheet date={date} what={pick} />
        </Sheet>
      )}
      <Row gap={10} style={{ marginTop: 12 }}>
        {MOODS.map((m) => (
          <Pressable key={m.v} onPress={() => pickMood(m.v)}
            style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: mood === m.v ? m.color + '30' : c.card, borderWidth: 1.5, borderColor: mood === m.v ? m.color : 'transparent' }}>
            <m.I size={24} color={mood === m.v ? m.color : c.muted} />
          </Pressable>
        ))}
      </Row>
      <TextInput multiline autoFocus scrollEnabled={false} onChangeText={write} onSelectionChange={(e) => setSel(e.nativeEvent.selection)} placeholder={t('journalPh')} placeholderTextColor={c.faint}
        style={{ minHeight: 320, marginTop: 14, fontSize: 17, lineHeight: 28, color: c.ink, textAlignVertical: 'top', textAlign: startAlign(), writingDirection: isRtl() ? 'rtl' : 'ltr', fontFamily: getLang() === 'fa' ? 'Vazirmatn_400Regular' : undefined }}>
        {/* Styled while typing; the markers stay, faded. */}
        {pieces(text).map((p, i) => <Text key={i} style={p.marker ? { color: c.faint } : p.mark && styles[p.mark]}>{p.text}</Text>)}
      </TextInput>
      {linking && (
        <Sheet onGone={() => setLinking(null)}>
          <LinkForm url={url} onChange={setUrl} onDone={() => { if (url.trim()) write(addLink(text, linking.start, linking.end, url.trim())); setSel({ start: 0, end: 0 }) }} />
        </Sheet>
      )}
      {pieces(text).filter((p) => p.url).map((p, i) => (
        <Tap key={i} onPress={() => void Linking.openURL(p.url!)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8 }}>
          <ExternalLink size={13} color={c.accentInk} /><Txt size={13} color={c.accentInk} numberOfLines={1}>{p.text}</Txt>
        </Tap>
      ))}
      {confirmSheet}
    </Page>
  )
}

function LinkForm({ url, onChange, onDone }: { url: string; onChange: (v: string) => void; onDone: () => void }) {
  useFullSheet()
  const close = useCloseSheet()
  // The sheet keeps its first copy of the props, so the typed address lives here too.
  const [value, setValue] = useState(url)
  const done = () => { onDone(); close() }
  return (
    <View>
      <SheetHead title={t('fmtLink')} />
      <Field inSheet autoFocus value={value} onChangeText={(v) => { setValue(v); onChange(v) }} placeholder={t('fmtAddress')} keyboardType="url" autoCapitalize="none" onSubmitEditing={done} />
      <Btn style={{ marginTop: 16 }} label={t('libSave')} onPress={done} />
    </View>
  )
}

/** The entry's cover or icon, picked like everywhere else; reads the store so the sheet stays current. */
function LookSheet({ date, what }: { date: string; what: 'cover' | 'icon' }) {
  const store = useStore()
  const entry = store.data.journal[date]
  return (
    <View>
      <SheetHead title={t(what)} />
      {what === 'cover'
        ? <CoverPicker none value={entry?.cover} onChange={(cover) => store.saveJournal(date, { cover })} />
        : <IconPicker allowNone value={entry?.icon} onChange={(icon) => store.saveJournal(date, { icon })} />}
    </View>
  )
}
