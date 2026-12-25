import { SignalArt } from '../../src/motion/SignalArt'
import { Swipe } from '../../src/motion/Swipe'
import { Reveal } from '../../src/motion/Reveal'
import { useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { PACKS, PACK_LANGS, PHRASES } from '../../src/content/phrases'
import { topWords } from '../../src/core/learn'
import { usualFix } from '../../src/core/fixes'
import { nameOf } from '../../src/core/languages'
import { INDIAN, isIndian, LANGUAGES, type Lang } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Check, Columns, Note, Row, Screen, T } from '../../src/design/ui'
import { PhraseRow } from '../../src/features/PhraseRow'
import { useRecording } from '../../src/features/useRecording'
import { errorText, useSay } from '../../src/features/useSay'
import { transcribe, usefulTerms, type Term } from '../../src/providers/sarvam'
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
        setTerms(await usefulTerms(t.transcript, code))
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
    try { setTerms(await usefulTerms(was.native, actual)) }
    catch (e) { setError(errorText(e)) } finally { setBusy('') }
  }
  const confirm = (l: Lang) => app.update(d => ({ profile: { ...d.profile, target: l, targets: [...new Set([...d.profile.targets, l])] } }))
  const isSaved = (t: Term) => app.data.saved.some(s => s.native === t.native && s.lang === lang)
  const save = (t: Term) => app.update(d => ({ saved: isSaved(t) ? d.saved.filter(s => !(s.native === t.native && s.lang === lang)) : [...d.saved, { ...t, lang: lang!, at: Date.now() }] }))
  const top = topWords(app.data.words[app.lang] ?? {})
  const wide = useWindowDimensions().width >= 1120
  const [i, setIndex] = useState(0)
  const examples = [...new Set([app.lang, 'ja' as const, 'es' as const, 'sw' as const, ...PACK_LANGS])].filter(l => l !== 'en' && PACKS[l])
  const example = examples[i % examples.length]!
  const line = PACKS[example]!.greet1!
  const move = (n:number) => setIndex(v => (v+n+examples.length)%examples.length)
  const phase = rec.recording ? 'Listening' : pending ? 'Clip ready' : 'Voice recorder'

  return (
    <Screen eyebrow="Speech to text" title="Listen" width={1080}>
      <Columns side={<>
        {!result && <Swipe left={{label:'Next example',icon:'arrow-right',run:()=>move(1)}} right={{label:'Previous example',icon:'arrow-left',run:()=>move(-1)}}>
          <Card tone="rose" style={{ minHeight:wide ? 392 : 290, justifyContent:'space-between', paddingVertical:32 }}>
            <Row style={{justifyContent:'space-between'}}>
              <T kind="label">Practice phrases</T><T kind="label">{i+1} / {examples.length}</T>
            </Row>
            <Reveal key={example} style={{gap:5,paddingVertical:12}}>
              <T center kind="eyebrow">{LANGUAGES[example]}</T>
              <T center kind="script">{line.native}</T>
              {line.roman !== line.native && <T center kind="small">{line.roman}</T>}
              <T center>Thank you</T>
            </Reveal>
            <Row style={{ justifyContent:'center' }}>
              <Button icon="volume-2" label="Hear" disabled={rec.recording} onPress={() => say(line.native,example)} />
              <Button icon="arrow-right" label="Next" onPress={()=>move(1)} />
            </Row>
            <Note text={sayError} bad />
          </Card>
        </Swipe>}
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
      <Card tone="blue" style={{minHeight:wide ? 392 : 340,justifyContent:'space-between',paddingVertical:32}}>
        <Row style={{justifyContent:'space-between'}}>
          <T kind="label">{phase}</T><T kind="label">{rec.recording ? rec.seconds+' / 28 s' : '28 s max'}</T>
        </Row>
        {rec.recording ? <View style={{height:116,flexDirection:'row',gap:4,alignItems:'center',justifyContent:'center'}}>
          {Array.from({length:27},(_,j)=><View key={j} style={{backgroundColor:c.ink,borderRadius:2,width:4,height:4+100*rec.level*Math.sin(Math.PI*j/26)*(.6+.4*Math.cos(j*5))}} />)}
        </View> : <SignalArt scan={false} width={wide ? 290 : 210} />}
        {!pending && !rec.recording && <Check label="Everyone speaking agrees to be recorded" checked={consent} onPress={()=>setConsent(v=>!v)} />}
        {pending ? <Row style={{justifyContent:'center'}}>
          <Button kind="primary" icon="arrow-up-circle" label={busy ? 'Working…' : 'Send to Sarvam'} disabled={!!busy} onPress={understand} />
          <Button label="Discard" disabled={!!busy} onPress={()=>setPending(null)} />
        </Row> : <Button kind="primary" icon={rec.recording ? 'square' : 'mic'} label={rec.recording ? 'Stop recording' : 'Start recording'} disabled={!rec.recording && (!consent || !!busy)}
          onPress={rec.recording ? rec.stop : () => {setError(''); void rec.start()}} />}
        {rec.recording && <Button label="Discard" onPress={rec.cancel} />}
      </Card>
      <T kind="small">English and Indian languages · Only clips you send go to Sarvam for transcription and translation.</T>
      <Note text={busy} />
      <Note text={error} bad />

      </Columns>
    </Screen>)
}
