/** Artwork panels for the destination's language. Languages without a regional panel use the world cover. */
export function coverTile(lang: string) {
  const language = lang.toLowerCase()
  if (language === 'it') return 0
  if (['tl', 'ceb', 'hil', 'ilo'].includes(language)) return 1
  if (language === 'en') return 2
  if (language.endsWith('-in')) return 3
  if (language === 'ja') return 4
  return 5
}
