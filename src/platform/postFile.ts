import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import type { DocumentPickerAsset } from 'expo-document-picker'

export async function readFile(a: DocumentPickerAsset) {
  const file = new File(a.uri)
  if (file.size > 520000) throw Error()
  return file.text()
}
export async function exportPost(json: string) {
  if (!await Sharing.isAvailableAsync()) throw Error()
  const file = new File(Paths.cache, `eaves-${Date.now()}.json`)
  try {
    file.write(json)
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' })
  } finally { if (file.exists) file.delete() }
}
