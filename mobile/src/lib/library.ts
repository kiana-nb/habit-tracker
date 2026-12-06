import type { ItemKind, ItemType, ItemUnit, LibItem, Part, ProgressLog } from './types'
import { num, t, type TKey } from './i18n'

/** Built-in units are translated; a custom unit is shown as typed. */
export const unitLabel = (u?: ItemUnit) => (!u ? '' : UNITS.includes(u) ? t(('u' + u[0].toUpperCase() + u.slice(1)) as TKey) : u)

export const KINDS: ItemKind[] = ['book', 'course', 'series', 'movie', 'video', 'trip', 'link', 'custom']
export const UNITS: ItemUnit[] = ['page', 'minute', 'section', 'episode']

/** Default way to measure progress for each kind. */
export const KIND_UNIT: Partial<Record<ItemKind, ItemUnit>> = { book: 'page', course: 'minute', video: 'minute', series: 'episode' }

export type Track = 'amount' | 'steps' | 'none'
/** Sections and episodes are ticked off one by one; every other unit is a running amount. */
export const isStepUnit = (u?: ItemUnit) => u === 'section' || u === 'episode'

// The user's types, kept here like the language so labels can be read anywhere.
let saved: ItemType[] = []
let order: string[] = []
let removed: string[] = []
export const setItemTypes = (types?: ItemType[], typeOrder?: string[], removedTypes?: string[]) => { saved = types ?? []; order = typeOrder ?? []; removed = removedTypes ?? [] }
export const savedType = (k: ItemKind) => saved.find((x) => x.id === k)
export const typeIds = (): ItemKind[] => {
  const rank = (id: ItemKind) => { const i = order.indexOf(id); return i < 0 ? order.length : i }
  return [...KINDS.filter((id) => !removed.includes(id)), ...saved.map((x) => x.id).filter((id) => !KINDS.includes(id))].sort((a, b) => rank(a) - rank(b))
}
export const unitOf = (k: ItemKind): ItemUnit | undefined => { const u = savedType(k)?.unit; return u === undefined ? KIND_UNIT[k] : u || undefined }
export const trackFor = (k: ItemKind): Track => { const u = unitOf(k); return !u ? 'none' : isStepUnit(u) ? 'steps' : 'amount' }

/** Guesses what a pasted link is from its host. */
export function guessKind(url: string): ItemKind | undefined {
  let host = ''
  try { host = new URL(/^https?:\/\//i.test(url) ? url : 'https://' + url).hostname.replace(/^www\./, '') } catch { return undefined }
  const path = url.toLowerCase()
  if (/linkedin\.com/.test(host) && path.includes('/learning')) return 'course'
  if (/(udemy|coursera|edx|udacity|skillshare|maktabkhooneh|faradars)\./.test(host)) return 'course'
  if (/(youtube\.com|youtu\.be|vimeo\.com|aparat\.com)/.test(host)) return 'video'
  if (/(imdb\.com|letterboxd\.com|netflix\.com|filimo\.com|namava\.ir)/.test(host)) return 'movie'
  if (/(goodreads\.com|fidibo\.com|taaghche\.com|ketabrah\.ir|amazon\.|audible\.)/.test(host)) return 'book'
  if (/(booking\.com|airbnb\.|tripadvisor\.|flightio\.com|alibaba\.ir)/.test(host)) return 'trip'
  return undefined
}

export function hostOf(url?: string) {
  if (!url) return ''
  try { return new URL(/^https?:\/\//i.test(url) ? url : 'https://' + url).hostname.replace(/^www\./, '') } catch { return url }
}

export const normUrl = (u: string) => {
  const s = u.trim()
  return !s ? '' : /^https?:\/\//i.test(s) ? s : 'https://' + s
}

export const looksLikeUrl = (s: string) => /^(https?:\/\/|www\.)\S+$/i.test(s.trim()) || /^[\w-]+(\.[\w-]+)+\/\S*$/.test(s.trim())

/** All steps that are not groups: episodes of a season, or plain sections. A group with no steps adds none. */
export function leaves(parts: Part[] = []): Part[] {
  return parts.flatMap((p) => (p.children ? leaves(p.children) : [p]))
}

export interface Progress {
  done: number
  total?: number
  /** 0..1, or null when there is nothing to measure against. */
  pct: number | null
}

export function progressOf(item: LibItem, logs: ProgressLog[]): Progress {
  if (item.parts) {
    const l = leaves(item.parts)
    const done = l.filter((p) => p.done).length
    return { done, total: l.length, pct: l.length ? done / l.length : null }
  }
  const done = logs.filter((x) => x.itemId === item.id).reduce((n, x) => n + x.amount, 0)
  if (item.total) return { done, total: item.total, pct: Math.max(0, Math.min(1, done / item.total)) }
  return { done, pct: item.status === 'done' ? 1 : null }
}

/** Marks a part and, for a parent, all of its children. A parent also follows its children. */
export function togglePart(parts: Part[], id: string): Part[] {
  const walk = (list: Part[]): Part[] => list.map((p) => {
    if (p.id === id) {
      const to = !(p.children ? partDone(p) : p.done)
      const set = (q: Part): Part => q.children?.length ? { ...q, children: q.children.map(set) } : { ...q, done: to }
      return set(p)
    }
    return p.children ? { ...p, children: walk(p.children) } : p
  })
  return walk(parts)
}

/** A group is done when it has steps and all of them are; an empty group is not. */
export const partDone = (p: Part): boolean => (p.children ? p.children.length > 0 && leaves(p.children).every((x) => x.done) : !!p.done)

/** The word for one group of steps (a season, a module…): the user's own, else Season for a series, else Part. */
export const groupWord = (item: Pick<LibItem, 'kind' | 'groupName'>) => item.groupName?.trim() || t(item.kind === 'series' ? 'libSeasonWord' : 'libGroupWord')
export const groupTitle = (item: Pick<LibItem, 'kind' | 'groupName'>, n: number) => `${groupWord(item)} ${num(n)}`
/** Title of the nth step; episodes are named as such, other steps are "Part n". */
export const stepTitle = (unit: ItemUnit | undefined, n: number) => t(unit === 'episode' ? 'libEpisode' : 'libStepN', { n })
