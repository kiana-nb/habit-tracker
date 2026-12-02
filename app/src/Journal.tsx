import { useState } from 'react'
import { ChevronLeft, ChevronRight, NotebookPen, Trash2 } from './lib/ui-icons'
import type { CalendarMode, JournalEntry, Mood } from './types'
import { fromKey, longDate } from './lib/date'
import { isRtl, t } from './lib/i18n'
import { MOODS, moodEmoji } from './parts'

/** Today's journal on the home screen: a preview of what was written, or a prompt to start. */
export function JournalCard({ entry, onOpen }: { entry?: JournalEntry; onOpen: () => void }) {
  const Go = isRtl() ? ChevronLeft : ChevronRight
  const text = entry?.text.trim()
  return (
    <button className={`journal-card ${text ? 'has-text' : ''}`} onClick={onOpen}>
      <span className="journal-ico"><NotebookPen size={16} /></span>
      <span className="journal-body">
        <b>{t('journalToday')}{entry?.mood && <em>{moodEmoji(entry.mood)}</em>}</b>
        <span dir="auto">{text || t('journalPrompt')}</span>
      </span>
      <Go size={18} className="journal-go" />
    </button>
  )
}

/** Full-screen page for writing one day's journal entry, like a notes app. Every change is saved right away. */
export function JournalSheet({ dateKey, cal, entry, onSave, onClear, onClose }: {
  dateKey: string
  cal: CalendarMode
  entry?: JournalEntry
  onSave: (e: Partial<JournalEntry>) => void
  onClear: () => void
  onClose: () => void
}) {
  const [text, setText] = useState(entry?.text ?? '')
  const [mood, setMood] = useState<Mood | undefined>(entry?.mood)
  const [confirmDel, setConfirmDel] = useState(false)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  // Save only the field that changed, so quick edits never overwrite each other.
  const write = (v: string) => { setText(v); onSave({ text: v }) }
  const pickMood = (m: Mood) => {
    const next = mood === m ? undefined : m
    setMood(next)
    onSave({ mood: next })
  }

  const Back = isRtl() ? ChevronRight : ChevronLeft
  return (
    <div className="journal-page" role="dialog" aria-label={t('journal')}>
      <header className="journal-top">
        <button className="journal-back" onClick={onClose}><Back size={20} />{t('journalDone')}</button>
        {entry && (
          confirmDel
            ? <button className="journal-del sure" onClick={() => { onClear(); onClose() }}>{t('deleteSure')}</button>
            : <button className="journal-del" onClick={() => setConfirmDel(true)} aria-label={t('journalDelete')}><Trash2 size={17} /></button>
        )}
      </header>

      <div className="journal-head">
        <small>{longDate(fromKey(dateKey), cal)}</small>
        <div className="moods" aria-label={t('mood')}>
          {MOODS.map((m) => (
            <button key={m.v} className={mood === m.v ? 'sel' : ''} onClick={() => pickMood(m.v)} aria-pressed={mood === m.v}><m.I size={24} /></button>
          ))}
        </div>
      </div>

      <textarea className="journal-text" dir="auto" autoFocus value={text} onChange={(e) => write(e.target.value)} placeholder={t('journalPh')} />

      <footer className="journal-meta">
        <span>{t('journalWords', { n: words })}</span>
        <span>{t('journalSaved')}</span>
      </footer>
    </div>
  )
}

export const journalPreview = (e?: JournalEntry) => (e ? `${moodEmoji(e.mood) ?? ''} ${e.text.trim()}`.trim() : '')
