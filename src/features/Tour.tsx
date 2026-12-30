import { usePathname } from 'expo-router'
import { useEffect, useState } from 'react'
import { Modal, Platform, Pressable, useWindowDimensions, View } from 'react-native'
import { TOURS } from '../content/tours'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Row, T } from '../design/ui'

interface Box { x: number; y: number; w: number; h: number }
/** The first thing on screen whose name holds these words. Phones show the words without the pointer. */
function find(at?: string): HTMLElement | undefined {
  if (!at || Platform.OS !== 'web') return
  const want = at.toLowerCase(), all = [...document.querySelectorAll<HTMLElement>('[aria-label], [role=button]')].filter(e => e.getClientRects().length && !e.closest('[aria-modal=true]') && !/^don’t know/i.test(e.getAttribute('aria-label') ?? ''))
  const name = (e: HTMLElement) => (e.getAttribute('aria-label') || e.textContent || '').trim().toLowerCase()
  return all.find(e => name(e) === want) ?? all.find(e => name(e).includes(want))
}

export function Tour() {
  const c = useTheme(), path = usePathname().replace(/(.)\/$/, '$1'), { width, height } = useWindowDimensions()
  const steps = TOURS[path]
  const [at, setAt] = useState(-1)
  const [box, setBox] = useState<Box>()
  useEffect(() => setAt(-1), [path])
  useEffect(() => {
    setBox(undefined)
    const el = find(steps?.[at]?.at)
    if (!el) return
    el.scrollIntoView({ block: 'center', inline: 'center' })
    const t = setTimeout(() => { const r = el.getBoundingClientRect(); setBox({ x: r.left - 8, y: r.top - 8, w: r.width + 16, h: r.height + 16 }) }, 120)
    return () => clearTimeout(t)
  }, [at, width, height])
  if (!steps) return null
  const step = steps[at]
  const below = box ? box.y + box.h / 2 < height / 2 : false
  const card = Math.min(360, width - 32)
  const left = box ? Math.max(16, Math.min(width - card - 16, box.x + box.w / 2 - card / 2)) : (width - card) / 2
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Don’t know how this works? Start the tutorial" onPress={() => setAt(0)}
      style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: width < 420 ? 6 : 8, minHeight: 32, paddingHorizontal: width < 420 ? 9 : 12, borderRadius: 16, borderWidth: 1, borderColor: c.action, backgroundColor: c.tint }}>
      <T kind="label" style={{ fontSize: width < 420 ? 11 : 12, letterSpacing: width < 420 ? 0 : .6 }}>DON’T KNOW HOW THIS WORKS?</T><Glyph name="arrow-right" size={14} color={c.action} />
    </Pressable>
    {!!step && <Modal visible transparent animationType="fade" onRequestClose={() => setAt(-1)}>
      <View style={{ flex: 1, overflow: 'hidden', backgroundColor: box ? 'transparent' : 'rgba(0,0,0,.72)', justifyContent: 'center' }}>
        {box && <View pointerEvents="none" style={[{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 14, borderWidth: 3, borderColor: c.action }, { boxShadow: '0 0 0 4000px rgba(0,0,0,.72), 0 0 24px 4px rgba(223,250,86,.55)' } as object]} />}
        {box && <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(8, Math.min(width - 40, box.x + box.w / 2 - 16)), top: below ? box.y + box.h + 4 : box.y - 36 }}><Glyph name={below ? 'arrow-up' : 'arrow-down'} size={32} color={c.action} /></View>}
        <View accessibilityLiveRegion="polite" style={[{ width: card, backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.rim, padding: 18, gap: 12 },
          box ? { position: 'absolute', left, ...(below ? { top: Math.min(height - 190, box.y + box.h + 42) } : { bottom: Math.min(height - 190, height - box.y + 42) }) } : { alignSelf: 'center' }]}>
          <T kind="small">Step {at + 1} of {steps.length}</T>
          <T>{step.say}</T>
          <Row style={{ justifyContent: 'space-between' }}><Button kind="plain" label="Close" onPress={() => setAt(-1)} />
            <Button kind="primary" label={at + 1 < steps.length ? 'Next' : 'Got it'} onPress={() => setAt(at + 1 < steps.length ? at + 1 : -1)} /></Row>
        </View>
      </View>
    </Modal>}
  </>
}
