import { View } from 'react-native'
import { useState } from 'react'
import { Bar, Button, Row, T } from '../design/ui'
import { GlassPage } from '../design/GlassPage'
import { useTheme } from '../design/theme'
import { Swipe } from '../motion/Swipe'
import { Reveal } from '../motion/Reveal'
import { Globe } from '../motion/Globe'
import { HelloTurn } from '../motion/Hello'
import { Glyph } from '../design/Glyph'

export const WELCOME = [
  ['Where will you go?', 'Choose a place or start with a language.'],
  ['Catch the words.', 'Listen to a conversation or scan a sign.'],
  ['Make them yours.', 'Hear a phrase, practice it and save it for later.'],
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
      {page > 0 && <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingVertical:24}}>
        {(page===1 ? ['mic','repeat','file-text'] as const : ['volume-2','book-open','heart'] as const).map((name,i)=>
          <View key={name} style={{backgroundColor:i===1?c.accent:c.panel,width:i===1?104:80,height:i===1?104:80,borderRadius:26,borderWidth:1,borderColor:c.rim,alignItems:'center',justifyContent:'center',transform:[{rotate:(i-1)*12+'deg'},{translateY:i===1?-14:6}]}}>
            <Glyph name={name} color={i===1?'#101114':c.ink} size={i===1?46:34}/>
          </View>)}
      </View>}
      <Swipe left={{ label: 'Next', icon: 'arrow-right', run: next }} right={page ? { label: 'Previous', icon: 'arrow-left', run: previous } : undefined}>
        <Reveal style={{ gap: 16 }}>
          <T kind="title">{title}</T>
          {lines.map((line, i) => <T key={i} kind="body">{line}</T>)}
          {page === 2 && <HelloTurn />}
        </Reveal>
      </Swipe>
    </View>
    <Row style={{ justifyContent: 'space-between' }}>
      <Button label="Previous" icon="arrow-left" disabled={!page} kind="plain" onPress={previous} />
      <Button label="Next" icon="arrow-right" kind="primary" onPress={next} />
    </Row>
  </GlassPage>
}
