import { View } from 'react-native'
import { useState } from 'react'
import { Bar, Button, Row, T } from '../design/ui'
import { GlassPage } from '../design/GlassPage'
import { useTheme } from '../design/theme'
import { Swipe } from '../motion/Swipe'
import { Reveal } from '../motion/Reveal'
import { Globe } from '../motion/Globe'
import { HelloTurn } from '../motion/Hello'
import { SarvamBrand } from './BuiltWith'

export const WELCOME = [
  ['The signs, the menus, the man at the auto stand.',
    'Imagine landing somewhere none of it is in a language you speak. You know exactly what you want to say.',
    'You just can’t say it. So you point at the menu, nod at the wrong price, and leave without asking.'],
  ['It happens to almost everyone.',
    '82.6% of travellers in a 2025 study reported communication difficulties abroad. 32% of US travellers choose destinations where English is widely spoken, just to avoid it.',
    'And India alone has 121 languages with more than 10,000 speakers each. No phrasebook covers that.'],
  ['eaves — the world speaks. Now you can, too.',
    'eaves helps you understand what you hear, read the signs around you and practice what to say back.',
    'Free, with no account — just a PIN for this device.'],
  ['Hear it. Scan it. Practice it. Pin it.',
    'Understand what you hear. Sarvam translates the speech around you online.',
    'Read the signs around you. Point your phone at a sign, a menu or a label. Scans use Sarvam.',
    'Practice what to say back. Across 50 levels in five bands, choose the meaning, listen without seeing the words, put them in order, type without hints, then type and listen with far less time. Three hearts a run.',
    'Pin where you heard it. Keep the phrase on the map of the street where you met it.',
    'Pick a companion. Fifty animals from all seven continents. Your pick learns beside you.'],
  ['Travellers already reach for help.',
    '59% use translation apps on trips and 54% have used real-time voice translation.',
    'When a conversation stalls, 68% of foreign visitors reach for a translation tool — and about 30% simply give up.',
    'eaves is for the 30%.'],
  ['Fifty levels. Three hearts. One animal that learns beside you.',
    'The phrase you heard at the auto stand becomes a level you practice, and the map keeps the place it came from. Your PIN and progress stay on this device. Built-in phrases and practice work without an account.',
    'Why not just use Google Translate?',
    'Google Translate offers live conversation in more than 70 languages and practice for some language pairs. eaves is built for the next step. Practice the phrase you just heard and pin it to the place you heard it.',
    'Why not Duolingo?',
    'Duolingo is a course with 40 languages, 153.1 million monthly users, streaks and an AI speaking partner on Video Call. It starts at unit one. eaves starts where you are standing — the auto stand, the shop, the landlord.',
    'What stops Google or Duolingo from copying this?',
    'The features can be copied. What ties them together is the habit you build. Hear it, scan it, practice it, pin it. Your companion grows with you.',
    'Google Translate translates. Duolingo teaches. eaves does the part in between. It starts with what you heard today, where you heard it, and ends with what you can say back.']
] as const

export function Welcome({ page, go }: { page: number; go: (n: number) => void }) {
  const [city, choose] = useState(-1)
  const [title, ...lines] = WELCOME[page]!
  const c = useTheme(), next = () => go(page + 1), previous = () => go(page - 1)
  return <GlassPage header={<Row style={{ width: '100%', alignSelf: 'center', maxWidth: 560, paddingHorizontal: 24, paddingVertical: 12, flexWrap: 'nowrap' }}>
    <Bar label="Setup progress" value={(page + 1) / 15} /><T kind="small">{page + 1} of 15</T>
    <Button label="Skip" kind="plain" onPress={() => go(WELCOME.length)} />
  </Row>} content={{ flexGrow: 1, maxWidth: 560, padding: 24, gap: 20 }}>
    <View style={{ flexGrow: 1, justifyContent: 'center', gap: 18 }}>
      {page === 0 && <View style={{ alignItems: 'center' }}><Globe size={185} show={city} onPick={choose} /></View>}
      <Swipe left={{ label: 'Next', icon: 'arrow-right', run: next }} right={page ? { label: 'Previous', icon: 'arrow-left', run: previous } : undefined}>
        <Reveal style={{ gap: 16 }}>
          <T kind="title">{title}</T>
          {lines.map((line, i) => <T key={i} kind={line.endsWith('?') || i === lines.length - 1 && page >= 4 ? 'strong' : 'body'} color={line.endsWith('?') ? c.signal : c.ink}>{line}</T>)}
          {page === 2 && <><HelloTurn /><SarvamBrand /></>}
        </Reveal>
      </Swipe>
    </View>
    <Row style={{ justifyContent: 'space-between' }}>
      <Button label="Previous" icon="arrow-left" disabled={!page} kind="plain" onPress={previous} />
      <Button label="Next" icon="arrow-right" kind="primary" onPress={next} />
    </Row>
  </GlassPage>
}
