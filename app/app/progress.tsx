import { useState } from 'react'
import { Image, View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { dayKey } from '../../src/core/data'
import { LANGUAGES } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { DotNumber } from '../../src/design/DotNumber'
import { Bar, Button, Card, Check, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { canSaveImage, copyText, drawCard, saveImage, shareCard } from '../../src/platform/share'
import { MASTERED, useApp } from '../../src/state'

export default function Progress() {
  const app = useApp()
  const c = useTheme()
  const [title, setTitle] = useState('')
  const [withStreak, setWithStreak] = useState(true)
  const [image, setImage] = useState('')
  const [note, setNote] = useState('')
  const mine = app.data.attempts.filter(a => a.lang === app.lang)
  const solo = mine.filter(a => a.correct && !a.assisted).length
  const language = LANGUAGES[app.lang]
  const facts = {
    title: title.trim() || `I am learning ${language}`,
    lines: [`${app.introduced} phrases practised`, `${solo} answers from memory`, `${app.mastered} phrases estimated as solid`, ...(withStreak && app.streak > 1 ? [`${app.streak} days in a row`] : [])],
  }
  const stat = (value: number, label: string, tone: 'rose' | 'blue' | 'aqua' | 'violet') => <Card tone={tone} style={{ flex: 1, minWidth: 130, padding: 16 }}><DotNumber value={value} label={label} color={c.ink} /><T kind="small" color={c.ink}>{label}</T></Card>
  const share = `${facts.title}. ${facts.lines.join(', ')}. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon`
  return (
    <Screen width={1080} eyebrow="Your memory" title="Progress" lead={`${language}, counted from your own practice`}>
      <Row style={{ alignItems: 'stretch', gap: 12 }}>
        {stat(app.introduced, 'phrases tried', 'blue')}
        {stat(app.mastered, 'estimated solid', 'aqua')}
        {stat(app.dueCount, 'due for review', 'violet')}
        {stat(app.streak, 'day streak', 'rose')}
      </Row>
      {!mine.length && <Card tone="soft"><T>Nothing here yet. Your first practice will show up.</T></Card>}
      <Card>
        <T kind="heading">By scene</T>
        {SCENE_IDS.map(s => {
          const list = PHRASES.filter(p => p.scene === s)
          const avg = (mode: 'recognise' | 'produce') => list.reduce((a, p) => a + app.mastery(p.id, mode), 0) / list.length
          return <View key={s} style={{ gap: 4, paddingVertical: 6 }}>
            <T>{SCENES[s]}</T>
            <Row><T kind="small" style={{ width: 92 }}>Say it</T><Bar value={avg('produce')} label={`${SCENES[s]}, say it`} /></Row>
            <Row><T kind="small" style={{ width: 92 }}>Understand</T><Bar value={avg('recognise')} label={`${SCENES[s]}, understand`} /></Row>
          </View>
        })}
        <T kind="small">Estimates use Bayesian Knowledge Tracing with assumed settings. A phrase counts as solid at {MASTERED * 100}%.</T>
      </Card>
      {mine.length > 0 && <Card>
        <T kind="heading">Recent practice</T>
        {mine.slice(-6).reverse().map(a => <T key={a.at + a.id} kind="small" color={c.ink}>
          {dayKey(a.at)} · {PHRASES.find(p => p.id === a.id)?.en ?? a.id} · {a.assisted ? 'with help' : a.correct ? 'from memory' : 'missed'}
        </T>)}
      </Card>}
      {app.introduced > 0 && <Card>
        <T kind="heading">Share card</T>
        <T kind="small">Only the lines you see here go on it. Nothing is posted for you.</T>
        <Field label="Headline" value={title} onChangeText={t => { setTitle(t); setImage('') }} maxLength={60} placeholder={`I am learning ${language}`} />
        <Check label="Include my streak" checked={withStreak} onPress={() => { setWithStreak(!withStreak); setImage('') }} />
        {canSaveImage && <Button icon="image" label="Preview card" onPress={() => void drawCard(facts).then(setImage, () => setNote('Could not draw the card.'))} />}
        {image ? <Image source={{ uri: image }} accessibilityLabel={share} style={{ width: '100%', maxWidth: 360, aspectRatio: 0.8, alignSelf: 'center', borderRadius: 16 }} /> : null}
        <Row>
          {image ? <Button kind="primary" icon="share" label="Share" onPress={() => void shareCard(facts, image).catch(() => setNote('Sharing was canceled.'))} /> : null}
          {image ? <Button icon="download" label="Save image" onPress={() => void saveImage(image)} /> : null}
          <Button icon={canSaveImage ? 'copy' : 'share'} label={canSaveImage ? 'Copy post text' : 'Share post text'} onPress={() => void copyText(share).then(() => setNote(canSaveImage ? 'Copied.' : ''))} />
        </Row>
        <Note text={note} />
      </Card>}
    </Screen>)
}
