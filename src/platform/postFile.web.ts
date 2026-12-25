import type { DocumentPickerAsset } from 'expo-document-picker'
import { saveFile } from './share'

export async function readFile(a: DocumentPickerAsset) {
  if (!a.file || a.file.size > 520000) throw Error()
  return a.file.text()
}
export async function exportPost(json: string) {
  await saveFile('eaves-post.json', json)
}
