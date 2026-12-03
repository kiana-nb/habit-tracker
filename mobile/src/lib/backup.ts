import { File, Paths } from 'expo-file-system'
import * as DocumentPicker from 'expo-document-picker'
import * as Sharing from 'expo-sharing'
import type { AppData } from './types'
import { toKey, today } from './date'
import { parseImport } from './store'

/** Writes a file to the cache and opens the share sheet (save to Files, Drive, send…). */
async function share(name: string, text: string, mimeType: string) {
  const file = new File(Paths.cache, name)
  if (file.exists) file.delete()
  file.create()
  file.write(text)
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name })
}

/** Same JSON as the web app's backup, so files move between the two. */
export const exportJSON = (data: AppData) =>
  share(`habits-backup-${toKey(today())}.json`, JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2), 'application/json')

export function exportCSV(data: AppData) {
  const rows = [['habit', 'date', 'count', 'target']]
  for (const h of data.habits)
    for (const [k, v] of Object.entries(data.checkIns[h.id] ?? {})) rows.push([h.name, k, String(v), String(h.schedule.timesPerDay)])
  const csv = '﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  return share(`habits-${toKey(today())}.csv`, csv, 'text/csv')
}

/** Lets the user pick a backup file; null when cancelled. Throws on an invalid file. */
export async function pickImport(): Promise<AppData | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true })
  if (res.canceled || !res.assets?.length) return null
  return parseImport(await new File(res.assets[0].uri).text())
}
