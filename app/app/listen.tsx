import { Icon } from '../../src/design/Icon'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { PHRASES } from '../../src/content/phrases'
import { topWords } from '../../src/core/learn'
import { usualFix } from '../../src/core/fixes'
import { nameOf } from '../../src/core/languages'
import { INDIAN, isIndian, LANGUAGES, type Lang } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Check, Columns, Panel, Note, Row, Screen, T } from '../../src/design/ui'
import { DotWave } from '../../src/motion/DotWave'
import { Pulse } from '../../src/motion/Pulse'
import { PhraseRow } from '../../src/features/PhraseRow'
import { useRecording } from '../../src/features/useRecording'
import { errorText, useSay } from '../../src/features/useSay'
import { transcribe, translate, usefulTerms, type Term } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

interface Result { native: string; english: string; code: string; sure: number | null }

export default function Listen() {
  const app = useApp()
  const c = useTheme()
  const { say, error: sayError } = useSay()
  const [consent, setConsent] = useState(false)
  const [pending, setPending] = useState<Blob | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [terms, setTerms] = useState<Term[]>([])
  const [check, setCheck] = useState<'ask' | 'pick' | 'done'>('ask')
  const rec = useRecording(clip => { setPending(clip); setResult(null); setTerms([]) }, setError)

  async function understand() {
    const clip = pending!
    setError(''); setBusy('Working out the language…')
    try {
      const t = await transcribe(clip, 'transcribe')
      if (!t.transcript.trim()) throw new Error('No clear speech came through. Move closer and record again.')
      const code = t.language_code ?? ''
      const english = code === 'en-IN' ? t.transcript : (await transcribe(clip, 'translate', code || 'unknown')).transcript
      const sure = t.language_probability ?? null
      setResult({ native: t.transcript, english, code, sure })
      setCheck('ask')
      setPending(null)
      app.heardClip({ language: code, probability: sure ?? 0.5 }, t.transcript)
      if (isIndian(code)) {
        setBusy('Picking words worth learning…')
        setTerms(await usefulTerms(t.transcript, LANGUAGES[code]))
      }
    } catch (e) { setError(errorText(e)) } finally { setBusy('') }
  }

  const lang = result && isIndian(result.code) ? result.code : null
  const unsure = !!result && (result.sure === null || result.sure < 0.6)
  const past = result ? usualFix(app.data.fixes, result.code) : null
  async function correct(actual: Lang) {
    const was = result!
    setResult({ ...was, code: actual, sure: null }); setCheck('done'); setTerms([])
    app.correctHeard(was.code, actual, was.native)
    setBusy('Picking words worth learning…')
    try {
      const english = await translate(was.native, actual, 'en-IN')
      setResult(r => r && { ...r, english })
    } catch { /* keep the first English if Sarvam cannot redo it */ }
    try { setTerms(await usefulTerms(was.native, LANGUAGES[actual])) }
    catch (e) { setError(errorText(e)) } finally { setBusy('') }
  }
  const confirm = (l: Lang) => app.update(d => ({ profile: { ...d.profile, target: l } }))
  const isSaved = (t: Term) => app.data.saved.some(s => s.native === t.native && s.lang === lang)
  const save = (t: Term) => app.update(d => ({ saved: isSaved(t) ? d.saved.filter(s => !(s.native === t.native && s.lang === lang)) : [...d.saved, { ...t, lang: lang!, at: Date.now() }] }))
  const top = topWords(app.data.words[app.lang] ?? {})
  const canRecord = consent && app.hasKey && !busy

  return (
    <Screen eyebrow="Hear it" title="Listen" lead="A short clip, recorded only when you tap." width={1080}>
      <Columns side={<>
        {!result && <Card tone="soft">
          <T kind="eyebrow">{busy ? 'Working' : 'What you will get'}</T>
          <T kind="heading">{busy || 'The language, the meaning and words to keep.'}</T>
          <T kind="small">Results appear here. Tell eaves when it is wrong and it remembers.</T>
        </Card>}
      {result && <Card>
        <T kind="eyebrow">{check === 'done' ? 'Language' : 'Likely language'}</T>
        <T kind="title">{nameOf(result.code) ?? 'Not one eaves recognises'}</T>
        {result.sure !== null && <Row><Bar value={result.sure} label="Detector confidence" /><T kind="small">{Math.round(result.sure * 100)}% detector confidence</T></Row>}
        {check !== 'done' && unsure && <Note text="This is uncertain. Short, noisy or mixed speech is hard. Check it below or record again." bad />}
        {check !== 'done' && past && nameOf(past.code) && <Note text={`You have corrected this before: it was ${nameOf(past.code)}.`} />}
        {check === 'ask' && <Row>
          <T kind="small">Is that right?</T>
          <Button icon="check" label="Yes" onPress={() => setCheck('done')} />
          <Button icon="x" label="No" onPress={() => setCheck('pick')} />
        </Row>}
        {check === 'pick' && <>
          <T kind="label">Which was it?</T>
          <Row>{(Object.keys(INDIAN) as Lang[]).filter(l => l !== result.code).map(l => <Button key={l} label={LANGUAGES[l]} onPress={() => correct(l)} />)}</Row>
        </>}
        <T kind="script" style={{ marginTop: 8 }}>{result.native}</T>
        <T>{result.english}</T>
        <T kind="label" style={{ marginTop: 8 }}>Which language should lessons use?</T>
        <Row>
          {[...new Set([...(lang ? [lang] : []), ...app.belief.slice(0, 3).map(b => b.lang)])].map(l =>
            <Button key={l} label={LANGUAGES[l]} selected={app.data.profile.target === l} onPress={() => confirm(l)} />)}
        </Row>
      </Card>}
      {lang && terms.length > 0 && <Card>
        <T kind="heading">Worth learning from that</T>
        <T kind="small">Picked by AI. Check before relying on them.</T>
        {terms.map(t => <PhraseRow key={t.native} {...t} saved={isSaved(t)} onSave={() => save(t)} onHear={() => say(t.native, lang)} />)}
        <Note text={sayError} bad />
      </Card>}
      {result && <Card>
        <T kind="heading">Useful to say next</T>
        {['greet0', 'greet4', 'way3', 'market0'].map(id => {
          const p = PHRASES.find(x => x.id === id)!, line = app.said(p)
          return line ? <PhraseRow key={id} {...line} meaning={p.en} onHear={() => say(line.native, app.lang)} /> : null
        })}
      </Card>}
      {top.length > 0 && <Card tone="soft">
        <T kind="heading">Heard most around you</T>
        <T kind="small">Counted on this device from your {LANGUAGES[app.lang]} clips.</T>
        <Row>{top.map(([w, n]) => <T key={w}>{w} <T kind="small">×{n}</T></T>)}</Row>
      </Card>}
      </>}>
      <Panel style={{ minHeight: 360 }}>
        <View style={{ alignItems: 'center', paddingVertical: 12, gap: 16 }}>
        <View accessibilityLiveRegion="polite"><T kind="heading" color={c.onStage} center>{rec.recording ? `Recording · ${rec.seconds}s of 28` : pending ? 'Clip ready' : 'Ready'}</T></View>
        {/* The dots follow the real microphone level. */}
        <DotWave level={rec.level} active={rec.recording} color={c.onStage} />
        <View style={{ width: 88, height: 88, alignItems: 'center', justifyContent: 'center', marginVertical: 20 }}>
        <View pointerEvents="none" style={{ position: 'absolute', width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderStyle: 'dashed', borderColor: c.stageMuted }} />
        <Pulse size={88} color={c.onStage} fast={rec.recording} />
        <Pressable accessibilityRole="button" accessibilityLabel={rec.recording ? 'Stop recording' : 'Start recording'} disabled={!rec.recording && !canRecord} onPress={rec.recording ? rec.stop : () => { setError(''); setPending(null); void rec.start() }}
          style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: c.onStage, alignItems: 'center', justifyContent: 'center', opacity: rec.recording || canRecord ? 1 : 0.45 }}>
          <Icon name={rec.recording ? 'square' : 'mic'} size={32} color={c.stage} />
        </Pressable>
        </View>
        {rec.recording && <Button label="Discard" onPress={rec.cancel} />}
        <Check color={c.onStage} label="The people I record are fine with it" checked={consent} onPress={() => setConsent(!consent)} />
        </View>
      </Panel>
      {!app.hasKey && <Card tone="soft">
        <T kind="strong">Listening needs your own Sarvam key</T>
        <T kind="small">Speech is recognised by Sarvam, not on this device. Add a key in Profile, or choose the language yourself and use the built-in phrasebook.</T>
      </Card>}
      {pending && <Row>
        <Button kind="primary" icon="arrow-up-circle" label={busy ? 'Working…' : 'Send to Sarvam'} disabled={!!busy} onPress={understand} />
        <Button label="Discard" disabled={!!busy} onPress={() => setPending(null)} />
      </Row>}
      <Note text={busy} />
      <Note text={error} bad />

      </Columns>
    </Screen>)
}
