/** The sign reader's language files, kept by the service worker and by the reader itself. */
export async function clearDownloads() {
  await caches?.delete('eaves-ocr-1').catch(() => false)
  indexedDB.deleteDatabase('keyval-store')
}
