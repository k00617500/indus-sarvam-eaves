// Developer check against the real Sarvam API. Spends a very small amount of your credit.
// Usage: set SARVAM_API_KEY in your shell (never in the app or in git), then: npm run sarvam:check
const key = process.env.SARVAM_API_KEY
if (!key) { console.error('Set SARVAM_API_KEY first.'); process.exit(1) }
async function post(path, body) {
  const res = await fetch('https://api.sarvam.ai' + path, {
    method: 'POST', headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) throw new Error(`${path} returned ${res.status}`)
  return res.json()
}
const t = await post('/translate', { input: 'How much is this?', source_language_code: 'en-IN', target_language_code: 'ta-IN', model: 'mayura:v1' })
console.log('translate ok:', t.translated_text)
const r = await post('/transliterate', { input: t.translated_text, source_language_code: 'ta-IN', target_language_code: 'en-IN' })
console.log('transliterate ok:', r.transliterated_text)
const a = await post('/text-to-speech', { text: t.translated_text, language_code: 'ta-IN', model: 'bulbul:v4-flash' })
console.log('voice ok:', a.audios?.[0]?.length > 0)
