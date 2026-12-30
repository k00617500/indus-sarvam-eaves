/**
 * Writes the built-in audiobook scripts: src/content/episodeLines/<language>.ts, from en.ts.
 * Run it again after changing en.ts: node --env-file=.env scripts/episode-lines.mjs [code ...]
 * Files that are already complete are left alone unless their code is given. The lines are written by AI and no native speaker has checked them.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import './ts-hooks.mjs'
const { LANGUAGES } = await import('../src/core/places.ts')
const { canTranslate } = await import('../src/core/support.ts')
const DIR = new URL('../src/content/episodeLines/', import.meta.url), file = code => new URL(code + '.ts', DIR), read = code => { const text = readFileSync(file(code), 'utf8'); return JSON.parse(text.slice(text.indexOf('['))) }
const english = read('en'), BATCH = 3, AT_ONCE = 6
const SCRIPT = { 'hi-IN': 'Devanagari', 'mr-IN': 'Devanagari', 'mai-IN': 'Devanagari', bho: 'Devanagari', raj: 'Devanagari', 'kok-IN': 'Devanagari', 'bn-IN': 'Bengali', 'as-IN': 'Bengali', 'ta-IN': 'Tamil', 'te-IN': 'Telugu', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam', 'pa-IN': 'Gurmukhi', 'od-IN': 'Oriya', 'ur-IN': 'Arabic', 'ks-IN': 'Arabic', pnb: 'Arabic', ar: 'Arabic', arz: 'Arabic', fa: 'Arabic', zh: 'Han', yue: 'Han', wuu: 'Han', ja: 'Hiragana', ko: 'Hangul', th: 'Thai', am: 'Ethiopic', he: 'Hebrew', el: 'Greek', ru: 'Cyrillic', uk: 'Cyrillic' }
const keys = [...new Set([1, 2, 3, 4].map(n => process.env['GEMINI_VOICE_KEY_' + n]).concat(process.env.GEMINI_KEY).filter(Boolean))]
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-3.5-flash'], done = new Set()
const plain = text => JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/gi, ''))
async function gemini(prompt) {
  for (const model of MODELS) for (const key of keys) {
    if (done.has(model + key)) continue
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(45_000), headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 16000, temperature: .2 } }) })
    if (r.status === 429 || r.status === 404 || r.status === 403) { done.add(model + key); setTimeout(() => done.delete(model + key), 45_000); continue }
    if (!r.ok) continue
    return plain((await r.json()).candidates[0].content.parts.filter(p => !p.thought).map(p => p.text ?? '').join(''))
  }
  throw Error('no model free')
}
async function sarvam(prompt) {
  const r = await fetch('https://api.sarvam.ai/v2/chat/completions', { method: 'POST', signal: AbortSignal.timeout(45_000), headers: { 'api-subscription-key': process.env.SARVAM_LLM_KEY || process.env.SARVAM_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'sarvam-105b', messages: [{ role: 'user', content: prompt }], max_tokens: 9000, temperature: .1, reasoning_effort: 'none' }) })
  if (!r.ok) throw Error('sarvam ' + r.status)
  return plain((await r.json()).choices[0].message.content)
}
const good = (code, lines, source) => Array.isArray(lines) && lines.length === source.length && lines.every((l, i) => typeof l === 'string' && l.trim() && l.length < 400 && (code === 'pcm' || l.trim() !== source[i]) && !/^[HT]:/.test(l)) &&
  (!SCRIPT[code] || lines.filter(l => new RegExp(`\\p{Script=${SCRIPT[code]}}`, 'u').test(l)).length >= lines.length - 1)
const ask = (code, part) => `Translate these short podcast conversations from English into natural, everyday spoken ${LANGUAGES[code]} (${code}), in its normal script.
Each conversation has ten lines. Lines 1, 3, 5, 7 and 9 are said by a woman; lines 2, 4, 6, 8 and 10 are said by a man. Where the grammar shows the gender of the speaker, use it. The lines the man says are phrases for a learner to copy, so make them what a polite local person would really say to a stranger. When the woman repeats the man's phrase, repeat it in the same words as his line.
No names, notes, romanisation, Markdown or added lines. Return only JSON: {"0":[ten strings],"1":[ten strings],...} with the same keys as here.
${JSON.stringify(Object.fromEntries(part.map(i => [i, english[i]])))}`
const wanted = process.argv.slice(2), jobs = [], out = {}
for (const code of Object.keys(LANGUAGES).filter(c => c !== 'en' && (!wanted.length || wanted.includes(c)))) {
  out[code] = !wanted.length && existsSync(file(code)) ? read(code) : []
  const missing = english.map((_, i) => i).filter(i => !good(code, out[code][i], english[i]))
  for (let i = 0; i < missing.length; i += BATCH) jobs.push({ code, part: missing.slice(i, i + BATCH), tries: 0 })
}
console.log(jobs.length, 'requests')
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let job; (job = jobs.shift());) {
    const { code, part } = job
    try {
      const got = await (canTranslate(code) && !job.tries ? sarvam : gemini)(ask(code, part))
      const bad = part.filter(i => { if (!good(code, got[i], english[i])) return true; out[code][i] = got[i].map(l => l.trim()); return false })
      writeFileSync(file(code), 'export default [\n' + english.map((_, i) => JSON.stringify(out[code][i] ?? null)).join(',\n') + '\n]\n')
      if (bad.length) throw Object.assign(Error('shape'), { bad })
    } catch (e) { if (job.tries < 4) jobs.push({ code, part: e.bad ?? part, tries: job.tries + 1 }); else console.log('gave up', code, part.join(), e.message); await new Promise(r => setTimeout(r, 8000)) }
  }
}))
for (const [code, lines] of Object.entries(out)) { const n = english.filter((s, i) => good(code, lines[i], s)).length; if (n < english.length) console.log(code, n + '/' + english.length) }
console.log('finished')
