import { isLand } from '../motion/landPixels'
import { API } from '../providers/sarvam'
import type { StyleSpecification } from 'maplibre-gl'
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

export const streetMap = (color:'dark'|'light'): StyleSpecification => ({
  version:8,
  sources:{carto:{type:'raster',tiles:[new URL(API+'/tiles',location.href).href+'?style='+color+'&z={z}&x={x}&y={y}'],tileSize:256,maxzoom:19}},
  layers:[{id:'streets',type:'raster',source:'carto'}],
})

/** Snap land to a Mercator grid, so the pixels follow the pins. */
export function pixelStyle():StyleSpecification {
  const coordinates:number[][]=[]
  const n=320
  const lat=(row:number)=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI
  for(let row=0;row<n;row++) for(let col=0;col<n;col++){
    const x=(col+.5)/n*360-180
    if(isLand(x,lat(row+.5))) coordinates.push([x,lat(row+.5)])
  }
  return {version:8,sources:{dots:{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'MultiPoint',coordinates}}}},
    layers:[{id:'ocean',type:'background',paint:{'background-color':'#091419'}},
      {id:'grid',type:'circle',source:'dots',paint:{'circle-color':'#345761','circle-radius':['interpolate',['linear'],['zoom'],0,.55,2,1.6,4,2]}}]}
}
