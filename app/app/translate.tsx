import { useRouter } from 'expo-router'
import { preparePost } from '../../src/core/posts'
import { useEffect, useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native'
import { PACKS, PACK_LANGS, PHRASES, type Phrase } from '../../src/content/phrases'
import { looksEnglish } from '../../src/core/guess'
import { similarity } from '../../src/core/learn'
import { EXTRA, isExtra, nameOf } from '../../src/core/languages'
import { isIndian, isLang, LANGUAGES, type Lang } from '../../src/core/places'
import { detectScript } from '../../src/core/script'
import { canTranslate, sarvamCode } from '../../src/core/support'
import { sans, useTheme } from '../../src/design/theme'
import { Button, Card, Check, Field, IconButton, Note, Row, Screen, T, useLayout } from '../../src/design/ui'
import { peek, taken } from '../../src/features/handoff'
import { useRecording } from '../../src/features/useRecording'
import { errorText, useSay } from '../../src/features/useSay'
import { copyText } from '../../src/platform/share'
import { romanise, transcribe, translate } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

type Source = Lang | 'local'
interface Out { native: string; roman: string; meaning: string; builtIn: boolean; lang: string }

export default function Translate() {
  const app = useApp()
  const router = useRouter()
  const c = useTheme()
  const [given] = useState(peek)
  useEffect(taken, [])
  const { say, error: sayError } = useSay()
  const lang: Lang = app.lang
  const [from, setFrom] = useState<Source>(given ? (isLang(given.from) ? given.from : 'en') : ['Filipino','Tagalog'].includes(app.data.profile.native) ? 'tl' : 'en')
  const [text, setText] = useState(given?.text ?? '')
  const [out, setOut] = useState<Out | null>(null)
  const [big, setBig] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  /** Empty means the language being learned. */
  const [extra, setExtra] = useState<string>(() => given && from !== 'en' ? 'en' : lang === 'en' && from === 'en' ? 'es' : '')
  const [picking, setPicking] = useState<'from' | 'to' | ''>(given?.from === 'unknown' ? 'from' : '')
  const [query, setQuery] = useState('')
  const target = extra ? sarvamCode(extra) : sarvamCode(lang)
  const can = canTranslate(lang)
  const targetName = from === 'local' ? 'English' : extra ? nameOf(extra)! : LANGUAGES[lang]
  const outputLang = isLang(extra) ? extra : lang
  const canSend = from === 'local' || sarvamCode(from) !== target
  const sourceName = from === 'local' ? LANGUAGES[lang] : LANGUAGES[from]
  const sourceLine = (p: Phrase) => from === 'local' ? '' : PACKS[from]?.[p.id]?.native ?? ''
  const outputLine = (p: Phrase) => !extra ? app.said(p) : isLang(extra) ? PACKS[extra]?.[p.id] : undefined
  const available = [...new Set([...PACK_LANGS, ...Object.keys(LANGUAGES), ...(picking === 'to' ? Object.keys(EXTRA) : [])])]
  const choose = (code: string) => {
    if (picking === 'from' && isLang(code)) { setFrom(code); if (!given) setText(''); else if (code !== 'en') setExtra('en') }
    if (picking === 'to') setExtra(code === lang ? '' : code)
    setOut(null); setQuery(''); setPicking(''); setError('')
  }
  /** A scanned sign keeps its script's language; a typed reply is detected by Sarvam. */
  const sourceOf = (input: string) => {
    if (given && isIndian(given.from) && input === given.text) return given.from
    const found = detectScript(input)
    return found?.langs.length === 1 ? found.langs[0]! : found?.langs.includes(lang) ? lang : 'auto'
  }
  const [consent, setConsent] = useState(false)

  /** Built-in phrases matching what is typed: works with no key and no internet. */
  const matches = !text.trim() || from === 'local' ? [] : PHRASES.map(p => {
    const t = text.trim().toLowerCase(), line = sourceLine(p).toLowerCase()
    return { p, score: line.includes(t) ? 1 : similarity(t, line) }
  }).filter(m => m.score >= 0.55).sort((a, b) => b.score - a.score).slice(0, 4)

  const keep = (result: Out, original: string) => {
    setOut(result)
    app.update(d => ({ history: [{ lang: isLang(result.lang) ? result.lang : lang, source: original, native: result.native, roman: result.roman, at: Date.now() }, ...d.history].slice(0, 20) }))
  }
  /** Counts edits, so a slow answer never replaces the one for newer words. */
  const turn = useRef(0)
  const known = useRef(new Map<string, Out>())
  const [guessed, setGuessed] = useState(false)
  /** The translation follows the words. It is asked for only after a pause, because each one counts toward the shared daily limit. */
  useEffect(() => {
    const mine = ++turn.current, input = text.trim(), fresh = () => turn.current === mine
    setError('')
    if (input.length < 2 || !canSend) { setBusy(false); setOut(null); setGuessed(false); return }
    const source = from === 'local' ? sourceOf(input) : from !== 'en' && looksEnglish(input) ? 'en-IN' : sarvamCode(from)
    const goal = from === 'local' ? 'en-IN' : target
    setGuessed(from !== 'local' && from !== 'en' && source === 'en-IN')
    if (source === goal) { setOut({ native: input, roman: '', meaning: '', builtIn: false, lang: goal === 'en-IN' ? 'en-IN' : outputLang }); return }
    const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim()
    const ready = from === 'local' ? undefined : PHRASES.find(p => plain(p.en) === plain(input) || plain(sourceLine(p)) === plain(input))
    const line = ready && outputLine(ready)
    if (line) { setBusy(false); setOut({ ...line, meaning: input, builtIn: true, lang: outputLang }); return }
    const key = [source, goal, input].join('|'), old = known.current.get(key)
    if (old) { setBusy(false); setOut(old); return }
    let later: ReturnType<typeof setTimeout>
    const soon = setTimeout(async () => {
      setBusy(true)
      try {
        const native = await translate(input, source, goal)
        const got: Out = { native, roman: '', meaning: input, builtIn: false, lang: from === 'local' ? 'en-IN' : extra || lang }
        known.current.set(key, got)
        if (!fresh()) return
        setOut(got)
        // How to say it costs another call, so it waits until the words have settled.
        if (from !== 'local' && isIndian(goal)) later = setTimeout(() => void romanise(native, goal).then(roman => {
          const full = { ...got, roman }
          known.current.set(key, full)
          if (fresh()) setOut(full)
        }, () => {}), 1500)
      } catch (e) { if (fresh()) { setOut(null); setError(errorText(e)) } } finally { if (fresh()) setBusy(false) }
    }, 800)
    return () => { clearTimeout(soon); clearTimeout(later) }
  }, [text, from, extra, lang])
  /** Kept in Recent once the person does something with it, so half-typed words are not. */
  const remember = () => { if (out && out.meaning && out.lang !== 'en-IN' && app.data.history[0]?.native !== out.native) keep(out, out.meaning) }
  const rec = useRecording(async clip => {
    setBusy(true); setError(''); setOut(null)
    try {
      const { transcript } = await transcribe(clip, 'translate', from === 'local' ? lang : 'unknown')
      if (!transcript.trim()) throw new Error('No clear speech came through.')
      if (from === 'local') setOut({ native: transcript, roman: '', meaning: `Said in ${LANGUAGES[lang]}`, builtIn: false, lang: 'en-IN' })
      else { setFrom('en'); setText(transcript.slice(0, 500)) }
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }, setError)

  const isSaved = !!out && app.data.saved.some(s => s.native === out.native && s.lang === out.lang)
  const { two } = useLayout()
  const half = { flex: two ? 1 : undefined, minWidth: 0, minHeight: 300 } as const
  return (
    <Screen title="Translate" width={1080}>
      <Row>
        <Button label={sourceName} icon="chevron-down" disabled={rec.recording} onPress={() => { setQuery(''); setPicking(picking === 'from' ? '' : 'from') }} />
        <T>→</T>
        <Button label={targetName} icon="chevron-down" disabled={rec.recording || from === 'local'} onPress={() => { setQuery(''); setPicking(picking === 'to' ? '' : 'to') }} />
        {can && lang !== 'en' && <Button icon="corner-down-left" label={`Their reply (${LANGUAGES[lang]})`} selected={from === 'local'} disabled={rec.recording} onPress={() => { setFrom('local'); setExtra(''); setText(''); setOut(null); setPicking('') }} />}
      </Row>
      {picking && <Card>
        <Field label={picking === 'from' ? 'Translate from' : 'Translate to'} placeholder="Search languages" value={query} onChangeText={setQuery} />
        <Row>{available.filter(k => nameOf(k)?.toLowerCase().includes(query.trim().toLowerCase())).slice(0,query ? 50 : 8).map(k =>
          <Button key={k} label={nameOf(k)!} selected={k === (picking === 'from' ? from : extra || lang)} onPress={() => choose(k)} />)}</Row>
        <Button kind="plain" label="Close" onPress={() => setPicking('')} />
      </Card>}
      {!canSend && <Note text="Choose two different languages." />}
      <View style={{ flexDirection: two ? 'row' : 'column', gap: 16, alignItems: 'stretch' }}>
        <Card style={half}>
          <T kind="label">{from === 'local' ? 'What they wrote' : sourceName}</T>
          <TextInput accessibilityLabel={from === 'local' ? 'What they wrote' : 'What you want to say'} value={text} onChangeText={setText} multiline maxLength={500} placeholderTextColor={c.muted}
            placeholder={from === 'tl' ? 'Kumusta?' : from === 'local' ? 'Type or paste their words' : PACKS[from]?.greet0?.native ?? 'Type here'}
            style={{ flex: 1, minHeight: 130, borderRadius: 12, fontFamily: sans, fontSize: 24, lineHeight: 34, color: c.ink, textAlignVertical: 'top', padding: 4, marginHorizontal: -4 }} />
          {from === 'local' && <Check label="The person I record is fine with it. The clip is sent to Sarvam when I stop." checked={consent} onPress={() => setConsent(!consent)} />}
          <Row style={{ minHeight: 48 }}>
            <Button icon={rec.recording ? 'square' : 'mic'} label={rec.recording ? `Stop · ${rec.seconds}s` : from === 'local' ? 'Record their reply' : 'Speak'} disabled={!rec.recording && (!canSend || (from === 'local' && !consent))} onPress={rec.recording ? rec.stop : rec.start} />
            {!!text && <Button kind="plain" icon="x" label="Clear" onPress={() => setText('')} />}
            <T kind="small" style={{ marginLeft: 'auto' }}>{text.length} / 500</T>
          </Row>
        </Card>
        <Card style={half}>
          <Row style={{ justifyContent: 'space-between' }}><T kind="label">{targetName}</T>{busy && <T kind="small">Translating…</T>}</Row>
          <View accessibilityLiveRegion="polite" style={{ flex: 1, minHeight: 130, gap: 8, opacity: busy && out ? .5 : 1 }}>
            {out ? <><T kind="script" style={{ fontSize: 24, lineHeight: 38 }}>{out.native}</T>
              {out.roman ? <T color={c.muted}>{out.roman}</T> : null}
              <T kind="small">{out.builtIn ? 'Built-in phrase, not yet checked by a native speaker.' : guessed ? 'Your words look like English, so they were read as English. Machine translation can be wrong.' : 'Machine translation. It can be wrong.'}</T></>
              : <T color={c.muted} style={{ fontSize: 24, lineHeight: 34 }}>{error ? '' : 'Translation'}</T>}
            <Note text={error || sayError} bad />
          </View>
          <Row style={{ minHeight: 48 }}>{out && <>
            {(!isExtra(out.lang) || out.lang === lang) && <Button icon="volume-2" label="Hear" onPress={() => { remember(); void say(out.native, out.lang) }} />}
            <IconButton icon="copy" label="Copy" onPress={() => { remember(); void copyText(out.native) }} />
            {out.lang !== 'en-IN' && <IconButton icon="maximize" label="Show full screen" onPress={() => { remember(); setBig(true) }} />}
            <IconButton icon="edit" label="Create post" onPress={() => { remember(); preparePost(nameOf(out.lang) ?? out.lang, out.native); router.push('/app/journal') }} />
            {isLang(out.lang) && <IconButton icon="bookmark" active={isSaved} label={isSaved ? 'Saved' : 'Save'} onPress={() => { remember(); if (!isSaved) app.update(d => ({ saved: [...d.saved, { native: out.native, roman: out.roman, meaning: out.meaning, lang: out.lang as Lang, at: Date.now() }] })) }} />}
          </>}</Row>
        </Card>
      </View>
      <T kind="small">Your words go to Sarvam each time you pause typing, or to Google Gemini if Sarvam fails. Speaking works in English and Indian languages.</T>
      {matches.length > 0 && !out?.builtIn && <Card>
        <T kind="label">Built-in phrases</T>
        {matches.map(({ p }) => <Button key={p.id} kind="plain" label={sourceLine(p)} disabled={!outputLine(p)} onPress={() => setText(sourceLine(p))} style={{ justifyContent: 'flex-start', paddingHorizontal: 0 }} />)}
      </Card>}
      {app.data.history.length > 0 && <Card>
        <T kind="label">Recent</T>
        {app.data.history.slice(0, 5).map(h => <Pressable key={h.at} accessibilityRole="button" onPress={() => { turn.current++; setBusy(false); setOut({ native: h.native, roman: h.roman, meaning: h.source, builtIn: false, lang: h.lang }) }}>
          <T>{h.native}</T><T kind="small">{h.source} · {LANGUAGES[h.lang]}</T>
        </Pressable>)}
        <Button kind="plain" label="Clear recent" onPress={() => app.update(() => ({ history: [] }))} />
      </Card>}
      <Modal visible={big} onRequestClose={() => setBig(false)} animationType="none" accessibilityViewIsModal>
        <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 20 }}>
          <T kind="hero" color={c.ink} center style={{ fontFamily: undefined, fontSize: 48, lineHeight: 66 }}>{out?.native}</T>
          <T color={c.muted} center>{out?.roman}</T>
          <T color={c.muted} center>{out?.meaning}</T>
          {out && !isExtra(out.lang) && <Button icon="volume-2" label="Play it to them" onPress={() => say(out.native, out.lang)} />}
          <Button label="Close" onPress={() => setBig(false)} />
          {sayError ? <T color={c.ink} center>{sayError}</T> : null}
        </ScrollView>
      </Modal>
    </Screen>)
}
