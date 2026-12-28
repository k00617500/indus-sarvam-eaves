import { View } from 'react-native'
import { useState } from 'react'
import { Bar, Button, Row, T } from '../design/ui'
import { GlassPage } from '../design/GlassPage'
import { useTheme } from '../design/theme'
import { Swipe } from '../motion/Swipe'
import { Reveal } from '../motion/Reveal'
import { Globe } from '../motion/Globe'
import { Glyph } from '../design/Glyph'

export const WELCOME = [
  ['Where will you use your next language?', 'Tap a place on the globe to explore. If you already know which language you want, you can choose it during setup.', 'Tell Eaves what brings you there so your first practice fits the conversations ahead.'],
  ['Which way is the exit?', 'Point Scan at a station sign to read its translation. When someone gives you directions out loud, open Listen to follow their words.'],
  ['Ask for directions yourself.', 'Hear the question once, then try saying it in Practice. Save it to your Phrasebook so you can find it again at the station.'],
] as const

export function Welcome({ page, go }: { page: number; go: (n: number) => void }) {
  const [city, choose] = useState(-1)
  const [title, ...lines] = WELCOME[page]!
  const c = useTheme(), next = () => go(page + 1), previous = () => go(page - 1)
  return <GlassPage header={<Row style={{ width: '100%', alignSelf: 'center', maxWidth: 560, paddingHorizontal: 24, paddingVertical: 12, flexWrap: 'nowrap' }}>
    <Bar label="Setup progress" value={(page + 1) / (WELCOME.length + 10)} /><T kind="small">{page + 1} of {WELCOME.length + 10}</T>
    <Button label="Skip" kind="plain" onPress={() => go(WELCOME.length)} />
  </Row>} content={{ flexGrow: 1, maxWidth: 560, padding: 24, gap: 20 }}>
    <View style={{ flexGrow: 1, justifyContent: 'center', gap: 18 }}>
      {page === 0 && <View style={{ alignItems: 'center' }}><Globe size={185} show={city} onPick={choose} /></View>}
      {page > 0 && <View style={{ alignSelf: 'center', width: '100%', maxWidth: 360, padding: 22, gap: 12, backgroundColor: c.panel, borderColor: c.rim, borderWidth: 1, borderRadius: 20 }}>
        <Row><Glyph name={page === 1 ? 'camera' : 'volume-2'} size={24} color={c.accent} /><T kind="small">{page === 1 ? 'Scan · Italian' : 'Phrasebook · Italian'}</T></Row>
        <T kind="heading">{page === 1 ? 'Uscita →' : 'Dov’è l’uscita?'}</T>
        <T color={c.muted}>{page === 1 ? 'Exit →' : 'Where is the exit?'}</T>
      </View>}
      <Swipe left={{ label: 'Next', icon: 'arrow-right', run: next }} right={page ? { label: 'Previous', icon: 'arrow-left', run: previous } : undefined}>
        <Reveal style={{ gap: 16 }}>
          <T kind="title">{title}</T>
          {lines.map((line, i) => <T key={i} kind="body">{line}</T>)}

        </Reveal>
      </Swipe>
    </View>
    <Row style={{ justifyContent: 'space-between' }}>
      <Button label="Previous" icon="arrow-left" disabled={!page} kind="plain" onPress={previous} />
      <Button label="Next" icon="arrow-right" kind="primary" onPress={next} />
    </Row>
  </GlassPage>
}
