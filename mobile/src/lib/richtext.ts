/**
 * The small markup the journal understands: **bold**, _italic_, `mono` and [text](address).
 * The text is stored as typed, so backups stay plain.
 */
export type Mark = 'bold' | 'italic' | 'mono' | 'link'
export type Piece = { text: string; mark?: Mark; marker?: boolean; url?: string }

const MARKUP = /\*\*([^*\n]+)\*\*|_([^_\n]+)_|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)/g

/** Splits text into pieces that together are exactly the input, with the markers flagged. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = []
  let from = 0
  const re = new RegExp(MARKUP)
  for (let m = re.exec(text); m; m = re.exec(text)) {
    // An underscore inside a word (a file name, say) is not italic.
    if (m[2] !== undefined && /[A-Za-z0-9]/.test(text[m.index - 1] ?? '')) { re.lastIndex = m.index + 1; continue }
    if (m.index > from) out.push({ text: text.slice(from, m.index) })
    const mark: Mark = m[1] !== undefined ? 'bold' : m[2] !== undefined ? 'italic' : m[3] !== undefined ? 'mono' : 'link'
    const inner = m[1] ?? m[2] ?? m[3] ?? m[4]
    const open = mark === 'bold' ? 2 : 1
    out.push({ text: m[0].slice(0, open), marker: true }, { text: inner, mark, url: m[5] }, { text: m[0].slice(open + inner.length), marker: true })
    from = m.index + m[0].length
  }
  if (from < text.length) out.push({ text: text.slice(from) })
  return out
}

/** The words without their markup, for one-line previews and search. */
export const plain = (text: string) => pieces(text).filter((p) => !p.marker).map((p) => p.text).join('')

const WRAP: Record<Exclude<Mark, 'link'>, string> = { bold: '**', italic: '_', mono: '`' }

/** Adds the mark around the selection, or removes it if it is already there. */
export function toggleMark(text: string, start: number, end: number, mark: Exclude<Mark, 'link'>) {
  const w = WRAP[mark]
  const sel = text.slice(start, end)
  if (text.slice(start - w.length, start) === w && text.slice(end, end + w.length) === w) return text.slice(0, start - w.length) + sel + text.slice(end + w.length)
  if (sel.length > w.length * 2 && sel.startsWith(w) && sel.endsWith(w)) return text.slice(0, start) + sel.slice(w.length, -w.length) + text.slice(end)
  return text.slice(0, start) + w + sel + w + text.slice(end)
}

export const addLink = (text: string, start: number, end: number, url: string) =>
  text.slice(0, start) + '[' + text.slice(start, end) + '](' + (/^[a-z]+:/i.test(url) ? url : 'https://' + url) + ')' + text.slice(end)
