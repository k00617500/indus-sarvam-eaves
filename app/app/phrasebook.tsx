import { LevelPractice } from '../../src/features/LevelPractice'
import { curriculum, meaningFor } from '../../src/core/curriculum'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { LANGUAGES } from '../../src/core/places'
import { Button, Card, Field, Grid, Note, Row, Screen, T } from '../../src/design/ui'
import { Tabs } from '../../src/design/Tabs'
import { PhraseRow } from '../../src/features/PhraseRow'
import { useSay } from '../../src/features/useSay'
import { useApp } from '../../src/state'

export default function Phrasebook() {
  const app = useApp()
  const router = useRouter()
  const { say, error } = useSay()
  const [q, setQ] = useState('')
  const [onlySaved, setOnlySaved] = useState(false)
  const [topic, setTopic] = useState(SCENE_IDS[0]!)
  const lang = app.lang
  const course = curriculum(app.data, lang)
  const meaning = meaningFor(app.data, lang)
  const saved = app.data.saved.filter(s => s.lang === lang)
  const has = (native: string) => saved.some(s => s.native === native)
  const toggle = (native: string, roman: string, meaning: string) => app.update(d => ({
    saved: has(native) ? d.saved.filter(s => !(s.native === native && s.lang === lang)) : [...d.saved, { native, roman, meaning, lang, at: Date.now() }],
  }))
  /** The last thing removed, so a stray swipe can be taken back. */
  const [removed, setRemoved] = useState<{ native: string; roman: string; meaning: string } | null>(null)
  const flip = (native: string, roman: string, meaning: string) => { setRemoved(has(native) ? { native, roman, meaning } : null); toggle(native, roman, meaning) }
  const match = (text: string) => text.toLowerCase().includes(q.trim().toLowerCase())
  return (
    <Screen width={1080} title="Phrasebook" lead={`${LANGUAGES[lang]} · works offline once loaded`}>
      <Field label="Search" value={q} onChangeText={setQ} />
      <Tabs label="Phrasebook" tabs={[['all', 'All'],['mine', 'Saved']] as const} open={onlySaved ? 'mine' : 'all'} onOpen={v => setOnlySaved(v === 'mine')} />
      {!onlySaved && !q.trim() && <LevelPractice key={lang + topic} scene={topic} list />}
      <Note text={error} bad />
      {removed && !has(removed.native) ? <Row><T kind="small">Removed from saved.</T><Button icon="corner-up-left" label="Undo" onPress={() => { toggle(removed.native, removed.roman, removed.meaning); setRemoved(null) }} /></Row> : null}
      {onlySaved ? (saved.length ? <Card>{saved.filter(s => match(s.meaning) || match(s.native) || match(s.roman)).map(s => <PhraseRow key={s.native} {...s} saved onSave={() => flip(s.native, s.roman, s.meaning)} onHear={() => say(s.native, lang)} />)}</Card>
        : <Card><T>Nothing saved yet. Tap the bookmark on a phrase, or save words after listening.</T></Card>)
        : <>{!q.trim() && <Tabs label="phrase topics" tabs={SCENE_IDS.map(s => [s, SCENES[s]] as const)} open={topic} onOpen={setTopic} />}
        {/* One topic at a time. A search looks through all of them. */}
        <Grid>{SCENE_IDS.filter(s => q.trim() || s === topic).map(scene => {
          const rows = PHRASES.filter(p => p.scene === scene && app.said(p) && [p.en, p.fil, meaning(p), app.said(p)!.native, app.said(p)!.roman].some(match)).sort((a,b) => course.order.indexOf(a.id) - course.order.indexOf(b.id))
          return rows.length ? <Card key={scene}>
            <T kind="heading">{SCENES[scene]}</T>
            {rows.map(p => { const line = app.said(p)!; return <PhraseRow key={p.id} {...line} meaning={meaning(p)} saved={has(line.native)} onSave={() => flip(line.native, line.roman, meaning(p))} onHear={() => say(line.native, lang)} /> })}
          </Card> : null
        }).filter(Boolean)}</Grid></>}
      {!onlySaved && !PHRASES.some(p => app.said(p)) && <Card><T>Choose a topic to save your first {LANGUAGES[lang]} phrases for offline practice.</T><Button kind="primary" label="Learn a topic" onPress={() => router.push('/app/learn')} /></Card>}
    </Screen>)
}
