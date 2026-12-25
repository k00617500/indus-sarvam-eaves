import { useRouter } from 'expo-router'
import { preparePost } from '../../src/core/posts'
import { useEffect, useState, useRef } from 'react'
import { Modal, Pressable, ScrollView,  } from 'react-native'
import { PACKS, PACK_LANGS, PHRASES, type Phrase } from '../../src/content/phrases'
import { similarity } from '../../src/core/learn'
import { EXTRA, isExtra, nameOf } from '../../src/core/languages'
import { isIndian, isLang, LANGUAGES, type Lang } from '../../src/core/places'
import { detectScript } from '../../src/core/script'
import { canTranslate, sarvamCode } from '../../src/core/support'
import { useTheme } from '../../src/design/theme'
import { Button, Card, Check, Columns, Field, Note, Row, Screen, T } from '../../src/design/ui'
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
    if (picking === 'from' && isLang(code)) { setFrom(code);if(given?.from==='unknown')setLive(true); if(given)setExtra(code==='en' ? (lang==='en'?'es':'') : 'en') }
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
  function usePhrase(p: Phrase) {
    const line = outputLine(p)
    invalidate()
    if (line) keep({ ...line, meaning: sourceLine(p), builtIn: true, lang: outputLang }, sourceLine(p))
  }
  const [live,setLive] = useState(given?.from!=='unknown')
  const version = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  function invalidate(){
    clearTimeout(timer.current)
    version.current++
    setBusy(false)
    setOut(null)
    setError('')
  }
  async function run(input = text) {
    invalidate()
    const id = version.current
    const exact = PHRASES.find(p=>sourceLine(p).trim().toLowerCase()===input.trim().toLowerCase())
    if(exact && outputLine(exact)) return usePhrase(exact)
    setBusy(true)
    try {
      const code = from==='local' ? 'en-IN' : target
      const native = await translate(input.trim(), from==='local'?sourceOf(input):sarvamCode(from), code)
      if(id!==version.current)return
      setBusy(false)
      const line = { native, roman:'', meaning:input.trim(), builtIn:false, lang:from==='local'?'en':extra || lang }
      if(isLang(line.lang)) keep(line,input.trim())
      else setOut(line)
      if(isIndian(code)){
        const roman = await romanise(native,code).catch(()=>'')
        if(id===version.current && roman){
          setOut(prev=>prev===line?{...line,roman}:prev)
          app.update(d=>({history:d.history.map((h,i)=>i===0 && h.native===native && h.source===input.trim()?{...h,roman}:h)}))
        }
      }
    } catch(e){if(id===version.current)setError(errorText(e))}
    finally {if(id===version.current)setBusy(false)}
  }
  useEffect(()=>{
    invalidate()
    if(live && text.trim() && canSend && !(given?.from==='unknown' && picking==='from')){
      const builtIn = matches.some(({p})=>sourceLine(p).toLowerCase()===text.trim().toLowerCase() && outputLine(p))
      timer.current=setTimeout(()=>void run(),builtIn ? 80 : 850)
    }
    return ()=>{clearTimeout(timer.current);version.current++}
  },[text,from,target,live,canSend])
  const rec = useRecording(async clip => {
    const id=++version.current
    setBusy(true); setError(''); setOut(null)
    try {
      const { transcript } = await transcribe(clip, 'translate', from === 'local' ? lang : 'unknown')
      if(id!==version.current)return
      if (!transcript.trim()) throw new Error('No clear speech came through.')
      if (from === 'local') setOut({ native: transcript, roman: '', meaning: `Said in ${LANGUAGES[lang]}`, builtIn: false, lang: 'en-IN' })
      else { setFrom('en'); setText(transcript) }
    } catch (e) { if(id===version.current)setError(errorText(e)) } finally { if(id===version.current)setBusy(false) }
  }, setError)

  const isSaved = !!out && app.data.saved.some(s => s.native === out.native && s.lang === out.lang)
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
        <Row>{available.filter(k => nameOf(k)?.toLowerCase().includes(query.trim().toLowerCase())).slice(0,query ? available.length : 12).map(k =>
          <Button key={k} label={nameOf(k)!} selected={k === (picking === 'from' ? from : extra || lang)} onPress={() => choose(k)} />)}</Row>
        <Button kind="plain" label="Close" onPress={() => setPicking('')} />
      </Card>}
      {!canSend && <Note text="Choose two different languages." />}
      <Columns side={<>

          {!out && <Card tone="violet" style={{flexGrow:1,minHeight:320,justifyContent:'center'}}>
            <Note text={error || sayError} bad />
            <T kind="eyebrow">{busy ? 'Working' : 'Your translation'}</T>
            <T kind="heading">{busy ? 'One moment…' : `It will appear here in ${targetName}.`}</T>
            <T kind="small">Show it full screen to the person in front of you, play it aloud, or save it.</T>
          </Card>}
          {out && <Card tone="aqua" style={{flexGrow:1,minHeight:320,justifyContent:'center'}}>
            <Note text={sayError} bad />
            <T kind="script">{out.native}</T>
            {out.roman ? <T color={c.muted}>{out.roman}</T> : null}
            <T>{out.meaning}</T>
            <T kind="small">{out.builtIn ? 'Built-in phrase, not yet checked by a native speaker.' : 'Machine translation. It can be wrong.'}</T>
            <Row>
              {(!isExtra(out.lang) || out.lang === lang) && <Button icon="volume-2" label="Hear" onPress={() => say(out.native, out.lang)} />}
              <Button icon="map-pin" label="Create post" onPress={() => { preparePost(nameOf(out.lang) ?? out.lang, out.native); router.push('/app/journal') }} />
              <Button icon="copy" label="Copy" onPress={() => void copyText(out.native)} />
              {out.lang !== 'en-IN' && <Button icon="maximize" label="Show full screen" onPress={() => setBig(true)} />}
              {isLang(out.lang) && <Button icon="bookmark" label={isSaved ? 'Saved' : 'Save'} disabled={isSaved}
                onPress={() => app.update(d => ({ saved: [...d.saved, { native: out.native, roman: out.roman, meaning: out.meaning, lang: out.lang as Lang, at: Date.now() }] }))} />}
            </Row>
          </Card>}
      </>}>
          <Card style={{flexGrow:1, minHeight:320}}>
          <Field editable={!rec.recording} label={from === 'local' ? 'What they wrote' : 'What you want to say'} value={text} onChangeText={v=>{invalidate();setText(v)}} multiline maxLength={500}
            placeholder={from === 'tl' ? 'Kumusta?' : from === 'local' ? '' : PACKS[from]?.greet0?.native} />
          <Row>
            <Button kind="primary" label={busy ? 'Working…' : 'Translate'} disabled={busy || !text.trim() || !canSend} onPress={() => run()} />
            <Button icon={rec.recording ? 'square' : 'mic'} label={rec.recording ? `Stop · ${rec.seconds}s` : from === 'local' ? 'Record their reply' : 'Speak'} disabled={!rec.recording && (!canSend || busy || (from === 'local' && !consent))} onPress={rec.recording ? rec.stop : ()=>{invalidate();void rec.start()}} />
          </Row>
          {from === 'local' && <Check label="The person I record is fine with it. The clip is sent to Sarvam when I stop." checked={consent} onPress={() => setConsent(!consent)} />}
          <Check checked={live} label="Translate as I type" onPress={()=>setLive(!live)} />
          <T kind="small">Built-in phrases stay here. Live translation sends other text after a pause. Speech goes to Sarvam when you stop. Gemini may help with global translations.</T>
          {matches.length > 0 && <Card tone="soft">
            <T kind="label">Built-in phrases</T>
            {matches.map(({ p }) => <Button key={p.id} kind="plain" label={sourceLine(p)} disabled={!outputLine(p)} onPress={() => usePhrase(p)} style={{ justifyContent: 'flex-start', paddingHorizontal: 0 }} />)}
            {!outputLine(matches[0]!.p) && <Note text={`No built-in ${targetName} pack for this phrase.`} />}
          </Card>}
          </Card>
      </Columns>
          {app.data.history.length > 0 && <Card>
            <T kind="label">Recent</T>
            {app.data.history.slice(0, 5).map(h => <Pressable key={h.at} accessibilityRole="button" onPress={() => {invalidate();setOut({ native: h.native, roman: h.roman, meaning: h.source, builtIn: false, lang: h.lang })}}>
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
