import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'
import shapes from '../content/atlas.json'

const COLORS = { ground: '#161B27', sea: '#1C3D70', park: '#1B4236', building: '#283247', road: '#4A5873', main: '#8391B0', border: '#6E7FA6', text: '#F2F5FB' }

/** Countries as plain shapes. It ships with the app, so there is always a map. */
export const offlineStyle: StyleSpecification = {
  version: 8,
  sources: { land: { type: 'geojson', data: { type: 'FeatureCollection', features: shapes.map(s => ({ type: 'Feature' as const, properties: { name: s.name }, geometry: { type: 'MultiPolygon' as const, coordinates: s.rings.map(r => [[...r, r[0]!].map(([x, y]) => [x! - 180, 90 - y!])]) } })) } } },
  layers: [
    { id: 'sea', type: 'background', paint: { 'background-color': COLORS.sea } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': COLORS.ground } },
    { id: 'borders', type: 'line', source: 'land', paint: { 'line-color': COLORS.border, 'line-width': .8, 'line-opacity': .7 } },
  ],
}

/** Repaints a street style so water, parks, roads and names are easy to tell apart in the dark. */
export function paint(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((l): LayerSpecification => {
    const from = 'source-layer' in l ? l['source-layer'] ?? '' : ''
    if (l.type === 'background') return { ...l, paint: { 'background-color': COLORS.ground } }
    if (l.type === 'fill') {
      const color = /^water/.test(from) ? COLORS.sea : from === 'building' ? COLORS.building : /park|landcover/.test(from) ? COLORS.park : from === 'transportation' ? COLORS.road : ''
      return color ? { ...l, paint: { 'fill-color': color, ...(from === 'landcover' ? { 'fill-opacity': .45 } : {}) } } : l
    }
    if (l.type === 'line') {
      const color = /^water/.test(from) ? COLORS.sea : from === 'transportation' ? (/motorway|trunk|primary|major/.test(l.id) && !/casing/.test(l.id) ? COLORS.main : /casing/.test(l.id) ? COLORS.ground : COLORS.road) : from === 'boundary' ? COLORS.border : ''
      return color ? { ...l, paint: { ...l.paint, 'line-color': color } } : l
    }
    if (l.type === 'symbol') return { ...l, paint: { ...l.paint, 'text-color': /^water/.test(from) ? '#A9CBFF' : COLORS.text, 'text-halo-color': '#0B0F18', 'text-halo-width': 1.4, 'text-opacity': 1 } }
    return l
  })
  return { ...style, layers }
}

type Engine = typeof import('maplibre-gl')
let engine: Promise<Engine> | undefined
/** Loads the map engine from our own address, once, the first time a map is opened. */
export const loadEngine = () => engine ??= new Promise<Engine>((done, fail) => {
  const base = (process.env.EXPO_BASE_URL ?? '') + '/map/', at = globalThis as unknown as { eavesMap?: Engine }
  if (at.eavesMap) return done(at.eavesMap)
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: base + 'maplibre-gl.css' })
  const script = Object.assign(document.createElement('script'), { type: 'module', src: base + 'start.js' })
  addEventListener('eaves-map', () => done(at.eavesMap!), { once: true })
  script.onerror = () => { engine = undefined; fail(new Error('The map could not load.')) }
  document.head.append(css, script)
})
const STREETS = 'https://tiles.openfreemap.org/styles/dark'
export const loadStreets = async () => {
  const r = await fetch(STREETS, { signal: AbortSignal.timeout(12_000) })
  if (!r.ok) throw new Error('streets ' + r.status)
  return paint(await r.json() as StyleSpecification)
}
