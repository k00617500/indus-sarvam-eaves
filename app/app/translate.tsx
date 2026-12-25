import { useEffect, useState } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { PHRASES, type Phrase } from '../../src/content/phrases'
import { similarity } from '../../src/core/learn'
import { EXTRA, isExtra, nameOf } from '../../src/core/languages'
import { INDIAN, isIndian, isLang, LANGUAGES, type Lang } from '../../src/core/places'
import { detectScript } from '../../src/core/script'
import { canTranslate, sarvamCode } from '../../src/core/support'
import { useTheme } from '../../src/design/theme'
import { Button, Card, Check, Columns, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { peek, taken } from '../../src/features/handoff'
import { useRecording } from '../../src/features/useRecording'
import { errorText, useSay } from '../../src/features/useSay'
import { copyText } from '../../src/platform/share'
import { filipinoToEnglish, romanise, transcribe, translate } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

type Source = 'en' | 'fil' | 'local'
interface Out { native: string; roman: string; meaning: string; builtIn: boolean; lang: string }

export default function Translate() {
  const app = useApp()
  const c = useTheme()
  const [given] = useState(peek)
  useEffect(taken, [])
  const { say, error: sayError } = useSay()
  const lang: Lang = app.lang
  const [from, setFrom] = useState<Source>(given ? (isIndian(given.from) ? 'local' : 'en') : app.data.profile.native === 'Filipino' ? 'fil' : 'en')
  const [text, setText] = useState(given?.text ?? '')
  const [out, setOut] = useState<Out | null>(null)
  const [big, setBig] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  /** Empty means the language being learned. */
  const [extra, setExtra] = useState('')
  const [more, setMore] = useState(false)
  const target = extra || sarvamCode(lang)
  const can = canTranslate(lang)
  const targetName = extra ? nameOf(extra)! : LANGUAGES[lang]
  /** A scanned sign keeps its script's language; a typed reply is detected by Sarvam. */
  const sourceOf = (input: string) => {
    if (given && isIndian(given.from) && input === given.text) return given.from
    // Several of these share a script, so the chosen language decides.
    if (isExtra(lang)) return lang
    const found = detectScript(input)
    return found?.langs.length === 1 ? found.langs[0]! : found?.langs.includes(lang) ? lang : 'auto'
  }
  const [consent, setConsent] = useState(false)

  /** Built-in phrases matching what is typed: works with no key and no internet. */
  const matches = text.trim().length < 3 || from === 'local' ? [] : PHRASES.map(p => {
    const t = text.trim().toLowerCase(), line = (from === 'fil' ? p.fil : p.en).toLowerCase()
    return { p, score: line.includes(t) ? 1 : similarity(t, line) }
  }).filter(m => m.score >= 0.55).sort((a, b) => b.score - a.score).slice(0, 4)

  const keep = (result: Out, original: string) => {
    setOut(result)
    app.update(d => ({ history: [{ lang, source: original, native: result.native, roman: result.roman, at: Date.now() }, ...d.history].slice(0, 20) }))
  }
  function usePhrase(p: Phrase) {
    const line = app.said(p)
    if (line) keep({ ...line, meaning: from === 'fil' ? p.fil : p.en, builtIn: true, lang }, p.en)
  }
  async function run(input = text) {
    setBusy(true); setError(''); setOut(null)
    try {
      if (from === 'local') {
        const english = await translate(input, sourceOf(input), 'en-IN')
        setOut({ native: english, roman: '', meaning: input, builtIn: false, lang: 'en-IN' })
      } else {
        const english = from === 'fil' ? await filipinoToEnglish(input.trim()) : input.trim()
        const native = target === 'en-IN' ? english : await translate(english, 'en-IN', target)
        if (extra) setOut({ native, roman: '', meaning: english, builtIn: false, lang: target })
        else keep({ native, roman: isIndian(lang) ? await romanise(native, lang) : '', meaning: english, builtIn: false, lang }, input.trim())
      }
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const rec = useRecording(async clip => {
    setBusy(true); setError(''); setOut(null)
    try {
      const { transcript } = await transcribe(clip, 'translate', from === 'local' ? lang : 'unknown')
      if (!transcript.trim()) throw new Error('No clear speech came through.')
      if (from === 'local') setOut({ native: transcript, roman: '', meaning: `Said in ${LANGUAGES[lang]}`, builtIn: false, lang: 'en-IN' })
      else setText(transcript)
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }, setError)

  const isSaved = !!out && app.data.saved.some(s => s.native === out.native && s.lang === out.lang)
  return (
    <Screen eyebrow="Say it" title="Translate" lead={from === 'local' ? `${LANGUAGES[lang]} to English` : `${from === 'fil' ? 'Filipino' : 'English'} to ${targetName}`} width={1080}>
      <Row>
        <Button label="English" selected={from === 'en'} onPress={() => { setFrom('en'); setOut(null) }} />
        <Button label="Filipino" selected={from === 'fil'} onPress={() => { setFrom('fil'); setOut(null) }} />
        {can && lang !== 'en' && <Button icon="corner-down-left" label={`Their reply (${LANGUAGES[lang]})`} selected={from === 'local'} onPress={() => { setFrom('local'); setText(''); setOut(null) }} />}
      </Row>
      {from !== 'local' && <Row>
        <Button kind="plain" icon="globe" label={more ? 'Fewer languages' : 'More languages'} onPress={() => setMore(!more)} />
        {more && <Button label={LANGUAGES[lang]} selected={!extra} onPress={() => { setExtra(''); setOut(null) }} />}
        {more && Object.entries({ ...INDIAN, ...EXTRA }).filter(([k]) => k !== lang).map(([k, name]) => <Button key={k} label={name} selected={extra === k} onPress={() => { setExtra(k); setOut(null) }} />)}
      </Row>}
      {!can && !extra && <Note text={`Sarvam does not translate ${LANGUAGES[lang]}. The built-in phrases below still work.`} />}
      {isExtra(extra) && <Note text={`${targetName} translation is formal, and eaves has no voice or lessons for it.`} />}
      <Columns side={<>
          <Note text={error || sayError} bad />
          {!out && <Card tone="soft">
            <T kind="eyebrow">{busy ? 'Working' : 'Your translation'}</T>
            <T kind="heading">{busy ? 'One moment…' : `It will appear here in ${targetName}.`}</T>
            <T kind="small">Show it full screen to the person in front of you, play it aloud, or save it.</T>
          </Card>}
          {out && <Card>
            <T kind="script">{out.native}</T>
            {out.roman ? <T color={c.muted}>{out.roman}</T> : null}
            <T>{out.meaning}</T>
            <T kind="small">{out.builtIn ? 'Built-in phrase, not yet checked by a native speaker.' : 'Machine translation. It can be wrong.'}</T>
            <Row>
              {(!isExtra(out.lang) || out.lang === lang) && <Button icon="volume-2" label="Hear" onPress={() => say(out.native, out.lang)} />}
              <Button icon="copy" label="Copy" onPress={() => void copyText(out.native)} />
              {out.lang !== 'en-IN' && <Button icon="maximize" label="Show full screen" onPress={() => setBig(true)} />}
              {isLang(out.lang) && <Button icon="bookmark" label={isSaved ? 'Saved' : 'Save'} disabled={isSaved}
                onPress={() => app.update(d => ({ saved: [...d.saved, { native: out.native, roman: out.roman, meaning: out.meaning, lang: out.lang as Lang, at: Date.now() }] }))} />}
            </Row>
          </Card>}
          {app.data.history.length > 0 && <Card>
            <T kind="label">Recent</T>
            {app.data.history.slice(0, 5).map(h => <Pressable key={h.at} accessibilityRole="button" onPress={() => setOut({ native: h.native, roman: h.roman, meaning: h.source, builtIn: false, lang: h.lang })}>
              <T>{h.native}</T><T kind="small">{h.source} · {LANGUAGES[h.lang]}</T>
            </Pressable>)}
            <Button kind="plain" label="Clear recent" onPress={() => app.update(() => ({ history: [] }))} />
          </Card>}
      </>}>
          <Field label={from === 'local' ? 'What they wrote' : 'What you want to say'} value={text} onChangeText={setText} multiline maxLength={500}
            placeholder={from === 'fil' ? 'Magkano po ito?' : from === 'en' ? 'How much is this?' : ''} />
          <Row>
            <Button kind="primary" label={busy ? 'Working…' : 'Translate'} disabled={!app.hasKey || busy || !text.trim() || (!extra && !can)} onPress={() => run()} />
            <Button icon={rec.recording ? 'square' : 'mic'} label={rec.recording ? `Stop · ${rec.seconds}s` : from === 'local' ? 'Record their reply' : 'Speak'} disabled={!rec.recording && (!app.hasKey || busy || (from === 'local' && !consent))} onPress={rec.recording ? rec.stop : rec.start} />
          </Row>
          {from === 'local' && <Check label="The person I record is fine with it. The clip is sent to Sarvam when I stop." checked={consent} onPress={() => setConsent(!consent)} />}
          {!app.hasKey && <Note text="Without a Sarvam key, type a few words and pick a built-in phrase below." />}
          {from === 'fil' && app.hasKey && <Note text="Filipino goes through English first, so check the English line." />}
          {matches.length > 0 && !extra && <Card tone="soft">
            <T kind="label">Built-in phrases</T>
            {matches.map(({ p }) => <Button key={p.id} kind="plain" label={from === 'fil' ? p.fil : p.en} disabled={!app.said(p)} onPress={() => usePhrase(p)} style={{ justifyContent: 'flex-start', paddingHorizontal: 0 }} />)}
            {!app.said(matches[0]!.p) && <Note text={`No built-in ${LANGUAGES[lang]} pack yet. This needs a key.`} />}
          </Card>}
      </Columns>
      <Modal visible={big} onRequestClose={() => setBig(false)} animationType="none" accessibilityViewIsModal>
        <ScrollView style={{ backgroundColor: c.stage }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 20 }}>
          <T kind="hero" color={c.onStage} center style={{ fontFamily: undefined, fontSize: 48, lineHeight: 66 }}>{out?.native}</T>
          <T color={c.stageMuted} center>{out?.roman}</T>
          <T color={c.stageMuted} center>{out?.meaning}</T>
          {out && !isExtra(out.lang) && <Button icon="volume-2" label="Play it to them" onPress={() => say(out.native, out.lang)} />}
          <Button label="Close" onPress={() => setBig(false)} />
          {sayError ? <T color={c.onStage} center>{sayError}</T> : null}
        </ScrollView>
      </Modal>
    </Screen>)
}
