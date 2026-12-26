import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../design/theme'
import { Button, Row, T } from '../design/ui'
import { isDemo } from '../platform/demo'

function Mosaic({ width, height }: { width: number; height: number }) {
  return <div aria-hidden style={{width, height, position:'absolute', inset:0, background:
    'radial-gradient(ellipse at 18% 8%, #38a3a563, transparent 53%), radial-gradient(ellipse at 86% 97%, #57cc9955, transparent 54%), linear-gradient(127deg,#124170,#081820 54%,#22577a)'}} />
}

/** The real app in a frame, with an invented learner. Saving and sending are switched off inside it. */
export function Preview({ width }: { width: number }) {
  const c = useTheme()
  const [page, setPage] = useState('')
  const [run, setRun] = useState(0)
  const wide = width >= 820
  const height = wide ? 680 : 640
  if (isDemo) return null
  const base = process.env.EXPO_BASE_URL ?? ''
  const frame = width
  return <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
    {!!page && <Row style={{ justifyContent: 'flex-end', padding: 12 }}>
      <Button kind="plain" icon="refresh-cw" label="Reload" onPress={() => setRun(run + 1)} />
      <Button kind="plain" icon="x" label="Close" onPress={() => setPage('')} />
    </Row>}
    <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <Mosaic width={width} height={height} />
      {page
        ? <iframe key={page + run} title="eaves preview" allow="microphone 'none'; camera 'none'; geolocation 'none'" src={`${base}/app/${page}?demo=1`}
            style={{ width: frame, maxWidth: '100%', height: frame < width ? height - 32 : height, border: 0, borderRadius: frame < width ? 26 : 0, background: c.bg, position: 'relative', transition: 'width .4s cubic-bezier(.2,.8,.2,1)' }} />
        : <View style={{ backgroundColor: c.bg, borderRadius: 16, padding: 26, gap: 12, maxWidth: 480, marginHorizontal: 16, alignItems: 'center' }}>
            <T kind="title" center>Try eaves, right here</T>
            <T center color={c.muted}>The real app with a sample learner. Click anything. Saving and sending are switched off.</T>
            <Row style={{ justifyContent: 'center' }}>
              <Button kind="primary" icon="book-open" label="Learn" onPress={() => setPage('learn')} />
              <Button icon="mic" label="Listen" onPress={() => setPage('listen')} />
              <Button icon="bar-chart-2" label="Progress" onPress={() => setPage('progress')} />
            </Row>
          </View>}
    </View>
  </View>
}
