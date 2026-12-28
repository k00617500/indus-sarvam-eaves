import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { PACKS, PHRASES } from '../../src/content/phrases'
import type { Cleaned, Clip } from '../../src/core/clip'
import { whereabouts, withThe, type Whereabouts } from '../../src/core/whereabouts'
import { PlaceSetup } from '../../src/features/PlaceSetup'
import { findMe } from '../../src/features/whereAmI'
import { Glyph } from '../../src/design/Glyph'
import { KEEP, type Translation } from '../../src/core/data'
import { alternatives, applyFixes, usualFix } from '../../src/core/fixes'
import { fits, decideLanguage, heardBySarvam, pieces, sameCode, type Guess, type Piece } from '../../src/core/identify'
import { nameOf } from '../../src/core/languages'
import { topWords } from '../../src/core/learn'
import { isIndian, isLang, LANGUAGES } from '../../src/core/places'
import { sarvamCode } from '../../src/core/support'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Columns, IconButton, Note, Row, Screen, T } from '../../src/design/ui'
import { handOff } from '../../src/features/handoff'
import { LanguagePicker } from '../../src/features/LanguagePicker'
import { PhraseRow } from '../../src/features/PhraseRow'
import { Player } from '../../src/features/Player'
import { clipKey, playClip, Recent } from '../../src/features/Recent'
import { Recorder } from '../../src/features/Recorder'
import { errorText, speechOf, useSay } from '../../src/features/useSay'
import { copyText } from '../../src/platform/share'
import { dropItem, saveItem } from '../../src/platform/storage'
import { decide, hear, identifyOnline, translate, usefulTerms, type Term } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

/** `raw` is what the checks heard before earlier corrections counted. New corrections are filed under it, so they can be undone. */
interface Result { raw?: string; native: string; roman: string; english: string; guesses: Guess[]; code: string; parts: Piece[]; at: number; by: string }
const SURE = .6

/** Languages that are easily heard as one another, offered first when one of them is wrong. */
const KIN = [['tl', 'ceb', 'hil', 'ilo', 'en'], ['id', 'ms', 'jv', 'su'], ['es', 'pt', 'it', 'ca', 'gl'], ['hi-IN', 'ur-IN', 'pa-IN', 'mr-IN', 'bho'], ['ar', 'arz', 'fa'], ['zh', 'yue', 'wuu'], ['ta-IN', 'ml-IN', 'te-IN', 'kn-IN'], ['ru', 'uk', 'bg', 'pl'], ['de', 'nl', 'da', 'sv', 'no']]

const cleanedText = (x: Cleaned) => `${x.voice.toFixed(1)} seconds of voice kept${x.clearer > 0 ? `, ${x.clearer} dB clearer than the background` : ''}.`
/** What happens to a recording, in order. The first two are finished by the time it is sent. */
function Stages({ clip }: { clip: Clip }) {
  const c = useTheme()
  return <View style={{ gap: 12, marginTop: 6 }}>{([['Background noise turned down', true], [clip.cleaned ? `Voice separated, ${clip.cleaned.voice.toFixed(1)} s of ${clip.seconds.toFixed(1)} s` : 'Voice separated', true], ['Finding the language and the words', false]] as [string, boolean][]).map(([t, ok]) =>
    <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Glyph name={ok ? 'check-circle' : 'loader'} size={20} color={ok ? '#80ED99' : c.muted} /><T>{t}</T></View>)}</View>
}

export default function Listen() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { say } = useSay()
  const [hint, setHint] = useState('auto')
  const [picking, setPicking] = useState<'' | 'hint' | 'fix'>('')
  const [clip, setClip] = useState<Clip | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [settled, setSettled] = useState(false)
  const [found, setFound] = useState<Whereabouts | null>(null)
  const [setup, setSetup] = useState(false)
  const [terms, setTerms] = useState<Term[]>([])
  /** Counts clips, so a slow answer never lands on a newer recording. */
  const turn = useRef(0)
  const job = useRef<AbortController>(undefined)
  useEffect(() => () => { turn.current++; job.current?.abort() }, [])

  /** English is never set here: it is the language the app is read in. */
  const learn = (l: string) => { if (isLang(l) && l !== 'en') app.update(d => ({ profile: { ...d.profile, target: l, targets: [...new Set([...d.profile.targets, l])] } })) }

  async function understand(sound: Clip, told: string, replaces?: Result) {
    const mine = ++turn.current, fresh = () => turn.current === mine
    job.current?.abort()
    const stop = job.current = new AbortController()
    setError(''); setTerms([]); setBusy('Working out the words and the language…')
    try {
      const heard = await hear(sound, told === 'auto' ? 'unknown' : told, stop.signal)
      if (!fresh()) return
      if (!(heard.second?.transcript || heard.sarvam?.transcript)?.trim()) throw new Error('No clear speech came through. Move closer and record again.')
      let guesses = await decideLanguage(heard)
      const words = (heard.sarvam?.transcript || heard.second?.transcript || '').trim()
      // A close call gets a second opinion from Sarvam Prism and Sarvam's language check.
      if (told === 'auto' && guesses[0] && (guesses[0].share < .8 && heardBySarvam(guesses[0].code) || !heard.second && !!heard.sarvam && !fits(sameCode(heard.sarvam.code), words)) && words.split(/\s+/).length > 2) {
        const [prism, check] = await Promise.all([decide(words).then(d => d.language.probabilities, () => null), identifyOnline(words).catch(() => '')])
        if (!fresh()) return
        guesses = await decideLanguage({ ...heard, prism, check })
      }
      // Earlier corrections on this device count too.
      const raw = guesses[0]?.code
      if (told === 'auto') guesses = applyFixes(guesses, app.data.fixes)
      const code = told !== 'auto' ? told : guesses[0]?.code ?? 'en'
      // Sarvam writes Indian languages best. For the rest its spelling is only a guess, so Sarvam 105B's is used.
      const split = heard.second?.segments.map(s => ({ text: s.text, code: sameCode(s.code) })).filter(s => s.text.trim()) ?? []
      const mixed = new Set(split.map(s => s.code)).size > 1
      const own = heardBySarvam(code) && !mixed && !!heard.sarvam?.transcript && (told !== 'auto' || !heard.second || sameCode(heard.sarvam.code) === code)
      const native = (own ? heard.sarvam!.transcript : heard.second?.transcript || heard.sarvam!.transcript).trim()
      let english = code === 'en' ? native : heard.second?.english?.trim() ?? ''
      const translation = english || translate(native, sarvamCode(code), 'en-IN').catch(() => '')
      const terms = isIndian(code) ? usefulTerms(native, code).catch(() => []) : undefined
      const parts = mixed ? split : await pieces(native)
      if (!fresh()) return
      const at = replaces?.at ?? Date.now(), sure = guesses.find(g => g.code === code)?.share ?? 0
      // An answer that an earlier correction turned around is only a suggestion until the person agrees.
      const known = told !== 'auto' || sure >= SURE && code === raw
      const show = (words: string) => fresh() && setResult({ raw: replaces?.raw ?? raw, native, roman: own ? '' : heard.second?.roman?.trim() ?? '', english: words, guesses, code, parts: new Set(parts.map(p => p.code)).size > 1 ? parts : [], at, by: own || !heard.second ? 'Sarvam Saaras' : heard.second.by === 'gemini' ? 'Sarvam Saaras and Gemini' : 'Sarvam Saaras and Sarvam 105B' })
      show(english)
      setSettled(told !== 'auto')
      // English alone says little about a place, so it does not open the setup pages.
      if (code !== 'en') void findMe(false).then(fix => { if (!fresh()) return; const w = whereabouts({ fix: fix ?? undefined, heard: code }); setFound(w); if (w && known) setTimeout(() => { if (fresh()) setSetup(true) }, 2600) })
      if (!english) { setBusy('Translating…'); english = await translation; if (!fresh()) return; show(english) }
      const row: Translation = { lang: code, source: english, native, roman: '', at, seconds: sound.seconds, peaks: sound.peaks.map(p => Math.round(p * 100) / 100) }
      app.update(d => {
        const list = [row, ...d.history.filter(h => h.at !== at)], extra = list.filter(h => !h.archived).slice(KEEP)
        extra.forEach(h => { if (h.seconds !== undefined) void dropItem(clipKey(h.at)) })
        return { history: list.filter(h => !extra.includes(h)) }
      })
      void sound.base64().then(b => saveItem(clipKey(at), b)).catch(() => fresh() && setError('The words are saved, but this device had no room for the sound.'))
      if (told === 'auto') app.heardClip({ language: code, probability: sure }, native)
      if (known) learn(code)
      if (terms) { setBusy('Picking words worth learning…'); const found = await terms; if (fresh()) setTerms(found) }
    } catch (e) { if (fresh()) setError(errorText(e)) } finally { if (fresh()) setBusy('') }
  }
  const take = (next: Clip | null) => { turn.current++; job.current?.abort(); setClip(next); setResult(null); setTerms([]); setError(''); setBusy(''); setPicking(''); setFound(null); setSetup(false); if (next) void understand(next, hint) }
  /** The person knows best. Their answer is kept, and the clip is heard again as that language. */
  function correct(actual: string) {
    const was = result!
    setPicking(''); app.correctHeard(was.raw ?? was.code, actual, was.native); learn(actual)
    if (clip) void understand(clip, actual, was); else { setSettled(true); setResult({ ...was, code: actual }); app.update(d => ({ history: d.history.map(h => (h.at === was.at ? { ...h, lang: actual } : h)) })) }
  }
  function open(h: Translation) {
    turn.current++; setClip(null); setBusy(''); setError(''); setTerms([]); setSettled(true)
    setResult({ native: h.native, roman: h.roman, english: h.source, code: h.lang, guesses: [], parts: [], at: h.at, by: '' })
    playClip(h)
  }

  const sure = result?.guesses.find(g => g.code === result.code)?.share
  const past = result ? usualFix(app.data.fixes, result.raw ?? result.code) : null
  const others = result ? [...new Set([...result.guesses.map(g => g.code), ...alternatives(app.data.fixes, result.code, [...(KIN.find(k => k.includes(result.code)) ?? []), ...app.belief.map(b => b.lang)], 5)])].filter(l => l !== result.code && nameOf(l)).slice(0, 5) : []
  const isSaved = (t: Term) => app.data.saved.some(s => s.native === t.native && s.lang === result?.code)
  const save = (t: Term) => app.update(d => ({ saved: isSaved(t) ? d.saved.filter(s => !(s.native === t.native && s.lang === result!.code)) : [...d.saved, { ...t, lang: result!.code as never, at: Date.now() }] }))
  const practice = result && isLang(result.code) && result.code !== 'en' ? result.code : app.lang
  const phrases = PHRASES.flatMap(p => { const line = PACKS[practice]?.[p.id] ?? app.data.book[`${practice}:${p.id}`]; return line ? [{ ...line, meaning: p.en }] : [] }).slice(0, 5)
  const top = topWords(Object.fromEntries(Object.entries(app.data.words[app.lang] ?? {}).filter(([w]) => fits(app.lang, w))))

  return <Screen title="Listen" width={1080}>
    <Columns side={
      <Card style={{ flexGrow: 1, minHeight: 380 }}>
        {!result ? <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
          <T kind="heading" color={c.muted}>{busy || 'What was said appears here'}</T>
          {!!busy && clip ? <Stages clip={clip} /> : <T kind="small">The language, the words as spoken, and what they mean. Sarvam hears 22 Indian languages and English. Gemini helps with the rest.</T>}
        </View> : <>
          <Row style={{ justifyContent: 'space-between' }}><T kind="label">{settled ? 'Language' : 'Likely language'}</T>{!!busy && <T kind="small">{busy}</T>}</Row>
          <T kind="title">{nameOf(result.code) ?? result.code}</T>
          {sure !== undefined && !settled && <Row><Bar value={sure} label="How far the checks agree" /><T kind="small">{Math.round(sure * 100)}% agreement</T></Row>}
          {!settled && past && past.code !== result.code && nameOf(past.code) && <Note text={`You have corrected this before: it was ${nameOf(past.code)}.`} />}
          {result.parts.length ? <View style={{ gap: 6 }}>{result.parts.map((p, i) => <View key={i}><T kind="small">{nameOf(p.code) ?? p.code}</T><T kind="script" style={{ fontSize: 22, lineHeight: 32 }}>{p.text}</T></View>)}</View> : <T kind="script" style={{ fontSize: 24, lineHeight: 36 }}>{result.native}</T>}
          {!!result.roman && result.roman !== result.native && <T kind="small">{result.roman}</T>}
          {!!result.english && result.english !== result.native && <><T kind="label" style={{ marginTop: 4 }}>In English</T><T>{result.english}</T><Player track={speechOf(result.english, 'en')} /></>}
          <Row>
            <IconButton icon="copy" label="Copy the words" onPress={() => void copyText(result.native)} />
            <Button icon="repeat" label="Translate" onPress={() => { handOff(result.native.slice(0, 1000), result.code); router.push('/app/translate') }} />
            {clip && <Button icon="refresh-cw" label="Try again" disabled={!!busy} onPress={() => void understand(clip, hint, result)} />}
          </Row>
          {!settled && <><T kind="small">Wrong language? Tap the right one and it is heard again.</T>
            <Row><Button icon="check" label="It is right" onPress={() => { setSettled(true); app.confirmHeard(result.raw ?? result.code, result.code); learn(result.code) }} />{others.map(l => <Button key={l} label={`${nameOf(l)}${result.guesses.some(g => g.code === l) ? ` ${Math.round(result.guesses.find(g => g.code === l)!.share * 100)}%` : ''}`} disabled={!!busy} onPress={() => correct(l)} />)}</Row></>}
          {picking === 'fix' ? <LanguagePicker label="What language was it?" value={result.code} onPick={correct} onClose={() => setPicking('')} /> : <Button kind="plain" label="Choose another language" disabled={!!busy} onPress={() => setPicking('fix')} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />}
          {found && <Button kind="primary" icon="map-pin" label={`Set up Eaves for ${withThe(found.place)}`} onPress={() => setSetup(true)} />}
          {!!result.by && <T kind="small">Written by {result.by}.{clip?.cleaned ? ` ${cleanedText(clip.cleaned)}` : ''}</T>}
        </>}
      </Card>}>
      <Card style={{ flexGrow: 1, minHeight: 380 }}>
        <Row style={{ justifyContent: 'space-between' }}><T kind="label">Voice recorder</T><Button icon="chevron-down" label={hint === 'auto' ? 'Detect language' : nameOf(hint)!} onPress={() => setPicking(picking === 'hint' ? '' : 'hint')} /></Row>
        {picking === 'hint' && <LanguagePicker label="What will you record?" detect="Detect the language" value={hint} onPick={l => { setHint(l); setPicking('') }} onClose={() => setPicking('')} />}
        <Recorder clip={clip} onClip={take} busy={!!busy} status={busy || undefined} note={clip ? undefined : 'Stopping sends the clip to be written down.'} />
        {clip && !!error && <Button icon="refresh-cw" kind="primary" label="Retry" disabled={!!busy} onPress={() => void understand(clip, hint)} />}
        <Note text={error} bad />
      </Card>
    </Columns>
    {found && setup && <PlaceSetup found={found} onClose={() => setSetup(false)} />}
    <Recent only="clips" onOpen={open} />
    <Columns side={<Card style={{ flexGrow: 1 }}>
      <T kind="heading">{terms.length ? 'Worth learning from that' : 'Heard most around you'}</T>
      {terms.length ? <>{terms.map(t => <PhraseRow key={t.native} {...t} saved={isSaved(t)} onSave={() => save(t)} onHear={() => void say(t.native, result!.code)} />)}</>
        : top.length ? <><T kind="small">Counted on this device from your {LANGUAGES[app.lang]} recordings.</T><Row>{top.map(([w, n]) => <T key={w}>{w} <T kind="small">×{n}</T></T>)}</Row></> : <T kind="small">Words that come up often in your recordings are counted here, on this device.</T>}
    </Card>}>
      <Card style={{ flexGrow: 1 }}>
        <T kind="heading">Say something back in {LANGUAGES[practice]}</T>
        {phrases.map(p => <PhraseRow key={p.native} {...p} onHear={() => void say(p.native, practice)} />)}
        {!phrases.length && <T kind="small">There are no built-in {LANGUAGES[practice]} phrases yet. Use Translate.</T>}
      </Card>
    </Columns>
  </Screen>
}
