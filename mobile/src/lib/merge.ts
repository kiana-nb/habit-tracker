import type { AppData } from './types'

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const hasId = (x: unknown): x is { id: string } => isObj(x) && typeof x.id === 'string'

/** Combines two values; where both have one, `b` wins. Lists of things with an id are joined by id. */
function join(a: unknown, b: unknown): unknown {
  if (b === undefined) return a
  if (a === undefined) return b
  if (Array.isArray(a) && Array.isArray(b)) {
    if (!a.every(hasId) || !b.every(hasId)) return b
    const seen = new Map(b.map((x) => [x.id, x]))
    const kept = a.filter((x) => !seen.has(x.id))
    // Local-only things stay after the shared ones, in the order each side had them.
    return [...b, ...kept]
  }
  if (isObj(a) && isObj(b)) {
    const out: Record<string, unknown> = { ...a }
    for (const k of Object.keys(b)) out[k] = join(a[k], b[k])
    return out
  }
  return b
}

/**
 * The data both devices agree on after each changed it: nothing either of them wrote is lost, and for the same
 * thing the `remote` copy wins. A deletion made on one side only comes back, which is the price of never losing data.
 */
export const mergeData = (local: AppData, remote: AppData): AppData => join(local, remote) as AppData

/** A short fingerprint of the data, to tell whether it changed since the last sync. */
export function fingerprint(data: AppData) {
  const s = JSON.stringify(data)
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return `${s.length}:${h}`
}
