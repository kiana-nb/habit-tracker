import { useState } from 'react'
import { ChevronLeft, ChevronRight, NotebookPen, X } from './lib/ui-icons'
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
      <span className="journal-ico"><NotebookPen size={19} /></span>
      <span className="journal-body">
        <b>{t('journalToday')}{entry?.mood && <em>{moodEmoji(entry.mood)}</em>}</b>
        <span dir="auto">{text || t('journalPrompt')}</span>
      </span>
      <Go size={18} className="journal-go" />
    </button>
  )
}

/** Full-height sheet for writing one day's journal entry. Every change is saved right away. */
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

  return (
    <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet journal-sheet">
        <div className="grab" />
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
          <div className="journal-title">
            <b>{t('journal')}</b>
            <small>{longDate(fromKey(dateKey), cal)}</small>
          </div>
          <span className="badge journal-badge"><NotebookPen size={19} /></span>
        </div>

        <label className="lbl">{t('mood')}</label>
        <div className="moods">
          {MOODS.map((m) => (
            <button key={m.v} className={mood === m.v ? 'sel' : ''} onClick={() => pickMood(m.v)} aria-pressed={mood === m.v}>{m.e}</button>
          ))}
        </div>

        <textarea className="journal-text" autoFocus value={text} onChange={(e) => write(e.target.value)} placeholder={t('journalPh')} />
        <p className="journal-meta">
          <span>{t('journalWords', { n: words })}</span>
          <span>{t('journalSaved')}</span>
        </p>

        <button className="primary" onClick={onClose}>{t('journalDone')}</button>
        {entry && (
          confirmDel
            ? <button className="danger" onClick={() => { onClear(); onClose() }}>{t('deleteSure')}</button>
            : <button className="ghost-danger" onClick={() => setConfirmDel(true)}>{t('journalDelete')}</button>
        )}
      </div>
    </div>
  )
}

export const journalPreview = (e?: JournalEntry) => (e ? `${moodEmoji(e.mood) ?? ''} ${e.text.trim()}`.trim() : '')
