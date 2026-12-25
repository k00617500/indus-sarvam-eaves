// Natural Earth public-domain country boundaries. Keep the map usable offline.
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoEquirectangular, geoStream } from 'd3-geo'

const data = JSON.parse(readFileSync('node_modules/world-atlas/countries-110m.json', 'utf8'))
const countries = feature(data, data.objects.countries).features
// Split polygons along the date line before drawing them on a flat map.
const projection = geoEquirectangular().translate([180,90]).scale(180/Math.PI)
const shapes = countries.map(({ properties, geometry }) => {
  const rings = []
  geoStream(geometry, projection.stream({
    polygonStart() {}, polygonEnd() {}, lineEnd() {},
    lineStart() { rings.push([]) },
    point(x,y) { rings.at(-1).push([Math.round(x*100)/100,Math.round(y*100)/100]) },
  }))
  return { name: properties.name, rings }
})
writeFileSync('src/content/atlas.json', JSON.stringify(shapes) + '\n')
