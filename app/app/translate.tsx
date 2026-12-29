import { Tabs as ModeTabs } from '../../src/design/ui'
import { dayKey } from '../../src/core/data'
import { caught } from '../../src/core/daily'
import { sameCode } from '../../src/core/identify'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Modal, ScrollView, TextInput, View } from 'react-native'
import { PACKS, PHRASES } from '../../src/content/phrases'
import type { Clip } from '../../src/core/clip'
import { KEEP, type Translation } from '../../src/core/data'
import { decideLanguage, heardBySarvam, identify } from '../../src/core/identify'
import { nameOf } from '../../src/core/languages'
import { isIndian, isLang } from '../../src/core/places'
import { preparePost } from '../../src/core/posts'
import { sarvamCode } from '../../src/core/support'
import { sans, useTheme } from '../../src/design/theme'
import { Button, Card, IconButton, Note, Row, Screen, T, useLayout } from '../../src/design/ui'
import { peek, taken } from '../../src/features/handoff'
import { LanguagePicker } from '../../src/features/LanguagePicker'
import { useMine, useOwn } from '../../src/features/myVoice'
import { Player } from '../../src/features/Player'
import { Recent } from '../../src/features/Recent'
import { Recorder } from '../../src/features/Recorder'
import { errorText, speechOf } from '../../src/features/useSay'
import { copyText } from '../../src/platform/share'
import { hear, isRough, romanise, identifyOnline, translate } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

interface Out { native: string; roman: string; builtIn: boolean; lang: string; from: string; source: string; /** The person's own version. */ mine?: boolean }
const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim()
const line = (code: string, id: string) => isLang(code) ? PACKS[code]?.[id] : undefined

export default function Translate() {
  const app = useApp()
  const router = useRouter()
  const c = useTheme()
  const { two } = useLayout()
  const own = useOwn()
  const [given] = useState(peek)
  useEffect(taken, [])
  const [from, setFrom] = useState(given && nameOf(given.from) ? (given.from === 'en-IN' ? 'en' : given.from) : 'auto')
  const { to: wanted } = useLocalSearchParams<{ to?: string }>()
  const [to, setTo] = useState<string>(() => given && given.from !== 'en' ? 'en' : wanted && nameOf(wanted) ? wanted : app.lang)
  useEffect(() => { if (wanted && nameOf(wanted)) { setTo(wanted); if (from === wanted) setFrom('auto'); router.setParams({ to: undefined }) } }, [wanted])
  const [text, setText] = useState(given?.text ?? '')
  /** What the words look like, worked out on this device. */
  const [found, setFound] = useState('')
  const [out, setOut] = useState<Out | null>(null)
  const [picking, setPicking] = useState<'' | 'from' | 'to'>('')
  const [talk, setTalk] = useState(false)
  const [clip, setClip] = useState<Clip | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [again, setAgain] = useState(0)
  const [big, setBig] = useState(false)
  const known = useRef(new Map<string, Out>())
  /** Counts edits, so a slow answer never replaces the one for newer words. */
  const turn = useRef(0)
  const force = useRef(false)
  const spoken = from === 'auto' ? found || 'en' : from
  useEffect(() => () => { turn.current++ }, [])

  /** The translation follows the words. It is asked for only after a pause, because each one counts toward the shared daily limit. */
  useEffect(() => {
    const mine = ++turn.current, input = text.trim(), fresh = () => turn.current === mine
    setError(''); setNote('')
    if (input.length < 2) { setBusy(''); setOut(null); setFound(''); return }
    const fast = force.current
    force.current = false
    const timer = setTimeout(() => void (async () => {
      let source = from
      if (from === 'auto') {
        let best = (await identify(input))[0]
        if (!fresh()) return
        // Hindi or Tamil typed in Latin letters looks like nothing the small model knows, so Sarvam is asked in close cases.
        if (best && best.share < .85 && input.split(/\s+/).length > 2 && /^[\p{Script=Latin}\p{N}\p{P}\s]+$/u.test(input)) {
          const online = sameCode(await identifyOnline(input).catch(() => ''))
          if (!fresh()) return
          if (online && online !== 'en') best = { code: online, share: .9 }
        }
        // Two or three letters could be anything, so a short start keeps the last answer.
        source = best && (best.share > .5 || !found) ? best.code : found || 'en'
        setFound(source)
      }
      if (source === to) { setBusy(''); setOut(null); setNote(`This already looks like ${nameOf(to)}. Choose another language to translate into.`); return }
      const built = PHRASES.find(p => [source === 'en' ? p.en : line(source, p.id)?.native ?? (source === 'tl' ? p.fil : '')].some(l => l && plain(l) === plain(input)))
      const ready = built && (to === 'en' ? { native: built.en, roman: '' } : line(to, built.id) ?? (to === 'tl' ? { native: built.fil, roman: '' } : undefined))
      if (ready && !fast) { setBusy(''); setOut({ ...ready, builtIn: true, lang: to, from: source, source: input }); return }
      // What the person taught comes before anything a model says.
      const own = app.data.taught.findLast(t => t.from === source && t.to === to && plain(t.source) === plain(input))
      if (own && !fast) { setBusy(''); setOut({ native: own.native, roman: '', builtIn: false, lang: to, from: source, source: input, mine: true }); return }
      const key = [source, to, input].join('|'), old = known.current.get(key)
      if (old && !fast) { setBusy(''); setOut(old); return }
      setBusy('Translating…')
      try {
        const native = await translate(input, sarvamCode(source), sarvamCode(to))
        const got: Out = { native, roman: '', builtIn: false, lang: to, from: source, source: input }
        known.current.set(key, got)
        if (fresh()) { setOut(got); app.update(d => ({ days: caught(d.days, dayKey(Date.now())) })) }
      } catch (e) { if (fresh()) { setOut(null); setError(errorText(e)) } } finally { if (fresh()) setBusy('') }
    })(), fast ? 0 : 600)
    return () => clearTimeout(timer)
  }, [text, from, to, again])

  const fresh = !!out && out.source === text.trim()
  const matches = fresh && out.lang === to && out.from === spoken

  /** Kept in Recent once the person does something with it, so half-typed words are not. */
  const remember = () => {
    if (!out || app.data.history.some(h => h.native === out.native && h.source === out.source)) return
    const row: Translation = { lang: out.lang, from: out.from, source: out.source, native: out.native, roman: out.roman, at: Date.now() }
    app.update(d => { let left = KEEP; return { history: [row, ...d.history].filter(h => h.archived || h.seconds !== undefined || left-- > 0) } })
  }
  // A translation that stays for a few seconds was meant, so it is kept.
  useEffect(() => { if (!out || busy) return; const t = setTimeout(remember, 4000); return () => clearTimeout(t) }, [out, busy])

  async function listen(next: Clip | null) {
    setClip(next)
    if (!next) return
    const mine = ++turn.current
    setBusy('Writing down what you said…'); setError('')
    try {
      const heard = await hear(next, from === 'auto' ? 'unknown' : from)
      if (turn.current !== mine) return
      const code = from !== 'auto' ? from : (await decideLanguage(heard))[0]?.code ?? 'en'
      const words = (heardBySarvam(code) && heard.sarvam?.transcript && (from !== 'auto' || !heard.second || sameCode(heard.sarvam.code) === code) ? heard.sarvam.transcript : heard.second?.transcript || heard.sarvam?.transcript || '').trim()
      if (!words) throw new Error('No clear speech came through. Record again, a little closer.')
      const english = heard.second?.english?.trim()
      // Sarvam 105B gives the English meaning with the words, so it is not asked for twice.
      if (to === 'en' && english && code !== 'en') known.current.set([code, 'en', words.slice(0, 1000)].join('|'), { native: english, roman: '', builtIn: false, lang: 'en', from: code, source: words.slice(0, 1000) })
      setFound(code); setFrom(code); force.current = false; setText(words.slice(0, 1000))
      if (words === text) setAgain(n => n + 1)
    } catch (e) { if (turn.current === mine) setError(errorText(e)) } finally { if (turn.current === mine) setBusy('') }
  }
  /** A swap asked for before the translation is ready happens when it arrives, so words never end up under the wrong language. */
  const waiting = useRef(false)
  useEffect(() => { waiting.current = false }, [text, from, to])
  useEffect(() => {
    if (!waiting.current) return
    if (matches) swap(); else if (error) waiting.current = false
  }, [out, error])
  const swap = () => {
    if (busy.startsWith('Writing')) return // The words being written down still belong to the present languages.
    if (text.trim().length > 1 && !matches) { waiting.current = true; if (!busy) setAgain(n => n + 1); return }
    waiting.current = false
    const was = matches ? out!.native : ''
    setFrom(to); setTo(spoken); setClip(null); setOut(null)
    if (was) known.current.set([to, spoken, was].join('|'), { native: text.trim(), roman: '', builtIn: false, lang: spoken, from: to, source: was })
    if (was) setText(was)
  }
  const pick = (code: string) => {
    if (picking === 'from') { if (code === to) setTo(spoken); setFrom(code) } else { if (code === spoken && from !== 'auto') setFrom(to); setTo(code) }
    setPicking('')
  }
  const [fixing, setFixing] = useState<string>()
  useEffect(() => setFixing(undefined), [out])
  const teach = () => {
    const was = out!, native = fixing!.trim()
    if (!native) return
    app.update(d => ({ taught: [...d.taught.filter(t => !(t.from === was.from && t.to === was.lang && plain(t.source) === plain(was.source))), { from: was.from, to: was.lang, source: was.source, native, at: Date.now() }].slice(-300) }))
    setOut({ ...was, native, roman: '', mine: true }); setNote('Learned. Eaves uses your version from now on.')
  }
  const isSaved = !!out && app.data.saved.some(s => s.native === out.native && s.lang === out.lang)
  const half = { flex: two ? 1 : undefined, minWidth: 0, minHeight: 360 } as const
  const words = { fontFamily: sans, fontSize: 24, lineHeight: 34 } as const
  return <Screen title="Translate" width={1080}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Button label={from === 'auto' ? (found && text.trim() ? `${nameOf(found)}, detected` : 'Detect language') : nameOf(from)!} icon="chevron-down" onPress={() => setPicking(picking === 'from' ? '' : 'from')} style={{ flex: 1 }} />
      <IconButton icon="repeat" label="Swap languages" onPress={swap} />
      <Button label={nameOf(to)!} icon="chevron-down" onPress={() => setPicking(picking === 'to' ? '' : 'to')} style={{ flex: 1 }} />
    </View>
    {!!picking && <LanguagePicker key={picking} label={picking === 'from' ? 'Translate from' : 'Translate into'} detect={picking === 'from' ? 'Detect the language' : undefined} value={picking === 'from' ? from : to} onPick={pick} onClose={() => setPicking('')} />}
    <View style={{ flexDirection: two ? 'row' : 'column', gap: 16, alignItems: 'stretch' }}>
      <Card style={half}>
        <Row style={{ justifyContent: 'space-between' }}><T kind="label">{text.trim() || from !== 'auto' ? nameOf(spoken) : 'Your words'}</T>
          <ModeTabs label="Translate" options={[['type','Type','edit-3'],['talk','Speak','mic']] as const} value={talk ? 'talk' : 'type'} onChange={v=>setTalk(v==='talk')} /></Row>
        {talk && <Recorder small clip={clip} onClip={n => void listen(n)} busy={!!busy} status={busy || undefined} />}
        <TextInput accessibilityLabel="What you want to say" value={text} onChangeText={t => { setText(t); if (from !== 'auto' && clip) setClip(null) }} multiline maxLength={1000} placeholderTextColor={c.muted} placeholder={talk ? 'Your words appear here. You can correct them.' : 'Type or paste here'}
          style={{ ...words, flex: 1, minHeight: talk ? 90 : 150, borderRadius: 12, color: c.ink, textAlignVertical: 'top', padding: 4, marginHorizontal: -4 }} />
        {!!text.trim() && !talk && <Player track={speechOf(text.trim(), spoken)} />}
        <Row style={{ minHeight: 44 }}>{!!text && <><Button kind="plain" icon="x" label="Clear" onPress={() => { setText(''); setClip(null) }} /><IconButton icon="copy" label="Copy your words" onPress={() => void copyText(text)} /></>}<T kind="small" style={{ marginLeft: 'auto' }}>{text.length} / 1000</T></Row>
      </Card>
      <Card style={half}>
        <Row style={{ justifyContent: 'space-between', minHeight: 44 }}><T kind="label">{nameOf(to)}</T><T kind="small">{busy}</T></Row>
        <View accessibilityLiveRegion="polite" style={{ flex: 1, minHeight: 110, gap: 6, opacity: out && (busy || !fresh) ? .5 : 1 }}>
          {out && fixing !== undefined ? <><TextInput accessibilityLabel="The right translation" value={fixing} onChangeText={setFixing} multiline autoFocus maxLength={1000} style={{ ...words, lineHeight: 38, minHeight: 110, borderRadius: 16, borderWidth: 1.5, borderColor: c.accent, padding: 14, color: c.ink, textAlignVertical: 'top' }} />
              <Row><Button kind="primary" label="Teach Eaves" disabled={!fixing.trim()} onPress={teach} /><Button kind="plain" label="Cancel" onPress={() => setFixing(undefined)} /></Row></>
            : out ? <><T style={{ ...words, lineHeight: 38 }}>{out.native}</T>{out.mine && <T kind="small" color={c.accent}>Your version</T>}
            {out.roman ? <T color={c.muted}>{out.roman}</T> : null}</>
            : <T color={c.muted} style={words}>{error || note ? '' : 'Translation'}</T>}
          <Note text={error} bad /><Note text={note} />
        </View>
        {out && <>
          {isRough(out.native) && <T kind="small">First draft. This language is hard for the AI, so tap Fix it when you know better.</T>}
          <Player track={speechOf(out.native, out.lang)} />
          <Row>{own ? <ModeTabs label="Voice" options={[['own','My voice','user'],['standard','Standard voice','volume-2']] as const} value={own.on ? 'own' : 'standard'} onChange={v=>void useMine(v==='own')} /> : <Button icon="user" label="Hear it in your own voice" onPress={() => router.push('/app/voice')} />}</Row>
          <Row>
            <IconButton icon="copy" label="Copy the translation" onPress={() => { remember(); void copyText(out.native) }} />
            <IconButton icon="refresh-cw" label="Translate again" onPress={() => { force.current = true; setAgain(n => n + 1) }} />
            <IconButton icon="maximize" label="Show full screen" onPress={() => { remember(); setBig(true) }} />
            <IconButton icon="edit" label="Create a post" onPress={() => { remember(); preparePost(nameOf(out.lang) ?? out.lang, out.native); router.push('/app/journal') }} />
            {isLang(out.lang) && <IconButton icon="bookmark" active={isSaved} label={isSaved ? 'Saved' : 'Save to phrasebook'} onPress={() => { remember(); if (!isSaved) app.update(d => ({ saved: [...d.saved, { native: out.native, roman: out.roman, meaning: out.source, lang: out.lang as never, at: Date.now() }] })) }} />}
            {fixing === undefined && matches && <Button icon="edit-3" label="Fix it" onPress={() => setFixing(out.native)} />}
            {isIndian(out.lang) && !out.roman && <Button label="How to say it" onPress={() => { const was = out; void romanise(was.native, was.lang).then(roman => setOut(o => (o === was ? { ...o, roman } : o)), e => setError(errorText(e))) }} />}
          </Row></>}
      </Card>
    </View>
    <T kind="small">Text is sent as you pause: to Sarvam, or to Gemini for a language Sarvam does not speak.</T>
    <Recent onOpen={h => { turn.current++; setClip(null); setTalk(false); setBusy(''); if (h.seconds !== undefined) { setFrom(h.lang); setTo(h.lang === 'en' ? app.lang : 'en'); setText(h.native.slice(0, 1000)); return }
      const source = h.from ?? 'en'
      known.current.set([source, h.lang, h.source.trim()].join('|'), { native: h.native, roman: h.roman, builtIn: false, lang: h.lang, from: source, source: h.source.trim() })
      setFrom(source); setTo(h.lang); setText(h.source); setAgain(n => n + 1) }} />
    <Modal visible={big && !!out} onRequestClose={() => setBig(false)} animationType="none" accessibilityViewIsModal>
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 20 }}>
        <T center style={{ fontFamily: undefined, fontSize: 48, lineHeight: 66 }}>{out?.native}</T>
        <T color={c.muted} center>{out?.roman || out?.source}</T>
        {out && <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}><Player track={speechOf(out.native, out.lang)} /></View>}
        <Button label="Close" onPress={() => setBig(false)} />
      </ScrollView>
    </Modal>
  </Screen>
}
