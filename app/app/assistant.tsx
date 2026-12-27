import { onWipe } from '../../src/core/wipe'
import { useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { ScrollView, TextInput, View } from 'react-native'
import { PHRASES, SCENES, type Scene } from '../../src/content/phrases'
import { PAGES, safeStep, understand } from '../../src/core/helper'
import { identify } from '../../src/core/identify'
import { totalXp } from '../../src/core/ladder'
import { nameOf } from '../../src/core/languages'
import { isLang, LANGUAGES } from '../../src/core/places'
import { sarvamCode } from '../../src/core/support'
import { sans, useTheme } from '../../src/design/theme'
import type { Icon } from '../../src/design/Glyph'
import { Button, Chips, IconButton, Note, T, useLayout } from '../../src/design/ui'
import { Creature } from '../../src/features/Creature'
import { Player } from '../../src/features/Player'
import { Recorder } from '../../src/features/Recorder'
import { errorText, say, speechOf } from '../../src/features/useSay'
import { act } from '../../src/motion/fx'
import { Reveal } from '../../src/motion/Reveal'
import { assist, dictate, translate } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

interface Line { id: number; me: boolean; text: string; bad?: boolean; /** Shown under the words. */ show?: { lang: string; words: string; from: string } | { scene: Scene } | { page: string; href: Href } }
/** Kept while the app is open, so leaving the page and coming back does not lose the talk. Nothing is saved. */
let talk: Line[] = []
onWipe(() => { talk = [] })

const quickFor = (language: string): [Icon, string][] => [['zap', 'Quiz me'], ['repeat', `How do you say “How much is this?” in ${language}?`], ['camera', 'Open scan'], ['mic', 'Open listen'], ['shopping-bag', 'Useful market phrases'], ['map-pin', 'Where is India Gate?'], ['bar-chart-2', 'What should I practice next?'], ['heart', 'How can I politely ask to try this dish in India?']]

export default function Assistant() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { side, height } = useLayout()
  const [lines, setLines] = useState(talk)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [mic, setMic] = useState(false)
  const [call, setCall] = useState(0)
  const [note, setNote] = useState('')
  const end = useRef<ComponentRef<typeof ScrollView>>(null)
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  const put = (l: Omit<Line, 'id'>) => { talk = [...talk, { ...l, id: Date.now() + Math.random() }].slice(-60); setLines(talk) }

  async function run(action: string, value: string, reply: string) {
    const at = value.indexOf('|'), code = value.slice(0, at), words = value.slice(at + 1)
    if (action === 'translate') {
      const from = (await identify(words))[0]?.code ?? 'en'
      if (from === code) return put({ me: false, text: reply })
      const out = await translate(words, sarvamCode(from), sarvamCode(code))
      return put({ me: false, text: reply, show: { lang: code, words: out, from: words } })
    }
    if (action === 'speak') { void say(words, code); return put({ me: false, text: reply, show: { lang: code, words, from: '' } }) }
    if (action === 'phrases') return put({ me: false, text: reply, show: { scene: value as Scene } })
    if (action === 'learn' && isLang(value)) { app.update(d => ({ profile: { ...d.profile, target: value, targets: [...new Set([...d.profile.targets, value])] } })); return put({ me: false, text: reply, show: { page: 'Practice', href: '/app/learn' } }) }
    const go: [string, Href] | undefined = action === 'open' ? [PAGES[value]![1], PAGES[value]![0] as Href] : action === 'practice' ? ['Practice', { pathname: '/app/learn', params: { scene: value } }] : action === 'challenge' ? ['Challenges', '/app/challenges?play=1' as Href] : action === 'find' ? ['Map', { pathname: '/app/maps', params: { find: value } }] : undefined
    put({ me: false, text: reply, show: go && { page: go[0], href: go[1] } })
    if (go) setTimeout(() => { if (here.current) router.push(go[1]) }, 700)
  }
  async function ask(raw: string) {
    const said = raw.trim().slice(0, 1000)
    if (!said || busy) return
    put({ me: true, text: said }); setText(''); setBusy(true); setCall(n => n + 1)
    try {
      const own = understand(said)
      if (own) return await run(own.action, own.value, own.reply)
      const next = app.recommend(() => .5), facts = { learning: LANGUAGES[app.lang], code: app.lang, dayStreak: app.streak, solidPhrases: app.mastered, phrasesDue: app.dueCount, challengePoints: totalXp(app.data.ladder), nextScene: next.scene, why: next.why, minutesPerPractice: app.data.profile.minutes }
      const out = await assist(JSON.stringify({ learner: facts, conversation: talk.slice(-8).map(l => ({ from: l.me ? 'person' : 'eaves', text: l.text.slice(0, 500) })) }))
      const step = safeStep(out)
      await run(step.action, step.value, out.reply.replace(/[*#`]/g, '').trim().slice(0, 1200) || 'Done.')
    } catch (e) { put({ me: false, bad: true, text: errorText(e) }) } finally { setBusy(false) }
  }
  useEffect(() => { const t = setTimeout(() => end.current?.scrollToEnd({ animated: true }), 60); return () => clearTimeout(t) }, [lines, busy])
  const animal = app.data.profile.animal ?? 'myna', first = !lines.length
  return <View style={{ flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: side ? 28 : 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
      <IconButton icon="arrow-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/app'))} />
      {!first && <Creature id={animal} size={54} call={call} />}
      <View style={{ flex: 1 }}><T kind="heading">Assistant</T><T kind="small">{busy ? 'Thinking…' : 'Powered by Sarvam 105B'}</T></View>
      {!first && <Button kind="plain" label="Clear" onPress={() => { talk = []; setLines([]) }} />}
    </View>
    <ScrollView ref={end} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, gap: 14, paddingVertical: 12, justifyContent: first ? 'center' : 'flex-end' }}>
      {first ? <View style={{ alignItems: 'center', gap: 14 }}>
        <Creature id={animal} size={Math.min(230, height * .3)} call={call} />
        <T kind="title" center>What do you need to say?</T>
        <T center color={c.muted}>Ask in any language. I can translate, read aloud, find places, start practice and open any page.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }}>{quickFor(LANGUAGES[app.lang]).map(([icon, q]) => <Button key={q} icon={icon} label={q} onPress={() => void ask(q)} />)}</View>
      </View> : lines.map(l => <Reveal key={l.id} style={{ alignItems: l.me ? 'flex-end' : 'flex-start', gap: 8 }}>
        <View style={{ maxWidth: '86%', paddingHorizontal: 16, paddingVertical: 11, borderRadius: 20, borderBottomRightRadius: l.me ? 5 : 20, borderBottomLeftRadius: l.me ? 20 : 5, backgroundColor: l.me ? '#22577A' : c.pane, borderWidth: l.me ? 0 : 1, borderColor: l.bad ? c.danger : c.rim }}><T>{l.text}</T></View>
        {l.show && 'words' in l.show && <View style={{ width: '100%', maxWidth: 520, borderRadius: 16, borderWidth: 1, borderColor: '#38A3A5', padding: 16, gap: 10 }}><T kind="small">{nameOf(l.show.lang)}{l.show.from ? ` · ${l.show.from}` : ''}</T><T kind="script">{l.show.words}</T><Player track={speechOf(l.show.words, l.show.lang)} /></View>}
        {l.show && 'scene' in l.show && <View style={{ width: '100%', maxWidth: 520, borderRadius: 16, borderWidth: 1, borderColor: c.rim, paddingHorizontal: 16 }}>
          {PHRASES.filter(p => p.scene === (l.show as { scene: Scene }).scene && app.said(p)).slice(0, 5).map(p => { const s = app.said(p)!; return <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}><View style={{ flex: 1 }}><T style={{ fontSize: 19, lineHeight: 28 }}>{s.native}</T><T kind="small">{p.en}</T></View><IconButton icon="volume-2" label={`Hear ${p.en}`} onPress={() => void say(s.native, app.lang)} /></View> })}
          <Button kind="plain" icon="book-open" label={`Practice ${SCENES[l.show.scene].toLowerCase()}`} onPress={() => router.push({ pathname: '/app/learn', params: { scene: (l.show as { scene: Scene }).scene } })} /></View>}
        {l.show && 'page' in l.show && <Button icon="arrow-right" label={`Open ${l.show.page}`} onPress={() => router.push((l.show as { href: Href }).href)} />}
      </Reveal>)}
      {busy && <T kind="small">Eaves is thinking…</T>}
    </ScrollView>
    <View style={{ gap: 8, paddingVertical: 12 }}>
      {!first && <Chips>{quickFor(LANGUAGES[app.lang]).slice(0, 6).map(([icon, q]) => <Button key={q} icon={icon} label={q} disabled={busy} onPress={() => void ask(q)} />)}</Chips>}
      {mic && <View style={{ borderWidth: 1, borderColor: c.rim, borderRadius: 18, padding: 14 }}><Recorder small clip={null} limit={30} busy={busy} status={busy ? 'Writing it down…' : undefined} note="Sarvam Dictate writes it down when you stop." onClip={clip => { if (!clip) return; setBusy(true); setNote(''); dictate(clip).then(t => { if (!t) throw new Error('No clear speech came through.'); setText(t); setMic(false) }).catch(e => setNote(errorText(e))).finally(() => setBusy(false)) }} /></View>}
      <Note text={note} bad />
      <View {...act('box')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.rim, borderRadius: 26, padding: 6, backgroundColor: c.pane }}>
        <IconButton icon="mic" label={mic ? 'Close the recorder' : 'Speak instead'} active={mic} onPress={() => setMic(!mic)} />
        <TextInput accessibilityLabel="Message to the assistant" value={text} onChangeText={setText} multiline numberOfLines={1} maxLength={1000} placeholder="Ask anything" placeholderTextColor={c.muted}
          onKeyPress={e => { const k = e.nativeEvent as unknown as KeyboardEvent; if (k.key === 'Enter' && !k.shiftKey && !k.isComposing) { e.preventDefault?.(); void ask(text) } }}
          style={{ flex: 1, minHeight: 48, maxHeight: 140, paddingVertical: 12, paddingHorizontal: 6, fontSize: 17, lineHeight: 24, fontFamily: sans, color: c.ink, borderRadius: 10 }} />
        <Button kind="primary" icon="arrow-up" label="Send" disabled={busy || !text.trim()} onPress={() => void ask(text)} style={{ borderRadius: 22, minHeight: 48 }} />
      </View>
    </View>
  </View>
}
