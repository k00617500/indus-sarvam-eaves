import { useEffect, useRef } from 'react'
import { CITIES, eachLand, project } from './geo'

const HELLO: Record<string, string> = {
  Vancouver: 'Hello · English', 'Mexico City': 'Hola · Spanish', 'São Paulo': 'Olá · Portuguese', Accra: 'Maakye · Twi', Paris: 'Bonjour · French', Nairobi: 'Habari · Swahili',
  Dubai: 'مرحبا · Arabic', Singapore: '你好 · Mandarin', Tokyo: 'こんにちは · Japanese', Manila: 'Kumusta · Filipino', Sydney: 'G’day · English', Delhi: 'नमस्ते · Hindi', Chennai: 'வணக்கம் · Tamil',
}
const PLACES: [string, number, number][] = [...CITIES, ['Delhi', 77.21, 28.61], ['Chennai', 80.27, 13.08]]
import { useReducedMotion } from './useReducedMotion'

/** A rotating pixel globe with city focus and two-axis dragging. */
export const greeting = (i: number) => { const city = PLACES[i % PLACES.length]![0]; return `${HELLO[city]} · ${city}` }
export function Globe({ size, show = -1 }: { size: number; /** Turn to this city and show its greeting. */ show?: number }) {
  const wanted = useRef(-1)
  wanted.current = show
  const ref = useRef<HTMLCanvasElement>(null)
  const rotation = useRef(-95)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = canvas.height = size * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const c = size / 2, r = size * 0.452
    let tilt = 0.32, zoom = 1, lastY=0, hoverX=0, hoverY=0
    const spot = (lon: number, lat: number, turn: number, radius: number) => project(lon, lat, turn, radius, tilt)
    let frame = 0, last = 0, visible = true, over = '', picked = ''
    // Thin the dots near the poles, where a square degree grid bunches them into lines.
    const land: [number, number][] = []
    let row = NaN, next = -999
    eachLand((lon, lat) => {
      if (lat !== row) { row = lat; next = -999 }
      if (lon >= next) { land.push([lon, lat]); next = lon + 2.6 / Math.max(0.2, Math.cos(lat * Math.PI / 180)) }
    })
    const born = performance.now()
    const draw = (turn: number) => {
      g.clearRect(0, 0, size, size)
      rotation.current = turn
      const night = !!(over || picked)
      const now = performance.now(), grow = reduced ? 1 : Math.min(1, (now - born) / 900), R = r * zoom * (0.82 + 0.18 * (1 - (1 - grow) ** 3))
      g.save()
      g.beginPath();g.arc(c,c,r,0,Math.PI*2);g.clip()
      const air = g.createRadialGradient(c, c, R * 0.86, c, c, R * 1.1)
      air.addColorStop(0, night ? '#6F7BFF00' : '#8FA8FF00')
      air.addColorStop(.55, night ? '#6F7BFF55' : '#8FA8FF40')
      air.addColorStop(1, night ? '#6F7BFF00' : '#8FA8FF00')
      g.fillStyle = air; g.fillRect(0, 0, size, size)
      const sea = g.createRadialGradient(c - R * 0.45, c - R * 0.5, R * 0.1, c, c, R)
      sea.addColorStop(0, night ? '#2B3A9E' : '#FFFFFF')
      sea.addColorStop(.6, night ? '#10163F' : '#FFFFFF')
      sea.addColorStop(1, night ? '#04050F' : '#FFFFFF')
      g.fillStyle = sea; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill()
      const paint = g.createLinearGradient(c - R, c - R, c + R, c + R)
      paint.addColorStop(0, night ? '#8FB4FF' : '#3457D5')
      paint.addColorStop(.5, night ? '#C9A2FF' : '#6B3FC4')
      paint.addColorStop(1, night ? '#69F9D0' : '#0F8F76')
      g.fillStyle = night ? paint : '#171924'
      for (const [lon, lat] of land) {
        const p = spot(lon,lat,turn,R*.992)
        if(p.z<=0 || Math.hypot(p.x,p.y)>r)continue
        const d = Math.max(1.6, Math.floor(R*.039*(.6+.4*p.z)))
        g.globalAlpha=.5+.5*p.z
        g.fillRect(Math.round(c+p.x-d/2),Math.round(c+p.y-d/2),d,d)
      }
      g.restore()

      for (const [city, lon, lat] of PLACES) {
        const p = spot(lon, lat, turn, R * 0.992)
        if (p.z <= 0.15 || Math.hypot(p.x,p.y)>r) continue
        const hot = city === over, open = city === picked
        g.fillStyle = night ? '#DFFA56' : '#000000'
        if (night && !reduced) {
          const beat = (now / 1400 + lon / 90) % 1
          g.globalAlpha = (1 - beat) * 0.5; g.strokeStyle = g.fillStyle; g.lineWidth = 1
          g.beginPath(); g.arc(c + p.x, c + p.y, size / 336 * (3 + Math.abs(beat) * 9), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1
        }
        g.beginPath(); g.arc(c + p.x, c + p.y, size / 336 * (hot || open ? 5 : 3), 0, Math.PI * 2); g.fill()
        if (!hot && !open) continue
        const text = `${HELLO[city]} · ${city}`
        g.font = '500 13px Urbanist_500Medium, system-ui'
        const w = g.measureText(text).width + 20
        const x = Math.max(4, Math.min(size - w - 4, c + p.x - w / 2)), y = Math.max(4, c + p.y - 40)
        g.fillStyle = night ? '#FFFFFF' : '#171824'
        g.beginPath(); g.roundRect(x, y, w, 28, 14); g.fill()
        g.fillStyle = night ? '#171824' : '#FFFFFF'
        g.fillText(text, x + 10, y + 19)
      }

    }
    // Drag to spin it by hand; it keeps a little momentum, then drifts on.
    let angle = rotation.current, speed = 0, held: number | null = null, travelled = 0
    const near = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect(), x = e.clientX - box.left - c, y = e.clientY - box.top - c
      if(Math.hypot(x,y)>r)return ''
      let best=Infinity,selected=''
      for(const [city,lon,lat] of PLACES){
        const p=spot(lon,lat,angle,r*zoom)
        const distance=Math.hypot(p.x-x,p.y-y)
        if(p.z>.12 && distance<best){selected=city;best=distance}
      }
      return selected
    }
    const down = (e: PointerEvent) => { held = e.clientX; lastY=e.clientY; travelled = 0; speed = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => {
      if (held === null) {
        if(picked || e.pointerType!=='mouse')return
        if(over && Math.hypot(e.clientX-hoverX,e.clientY-hoverY)<32)return
        hoverX=e.clientX;hoverY=e.clientY
        const found = near(e)
        if (found !== over) { over = found; canvas.style.cursor = found ? 'pointer' : 'grab'; draw(angle) }
        return
      }
      travelled += Math.abs(e.clientX - held)+Math.abs(e.clientY-lastY)
      if(travelled>4){picked='';over=''}
      tilt=Math.max(-1.3,Math.min(1.3,tilt+(e.clientY-lastY)/r))
      lastY=e.clientY
      speed = (e.clientX - held) * 120 / (r*zoom); held = e.clientX; angle += speed
      if (reduced) draw(angle)
    }
    const up = (e: PointerEvent) => {
      if (held !== null && travelled < 5) { const found = over || near(e); picked = picked || e.type==='pointercancel' ? '' : found; over=''; draw(angle) }
      held = null; canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
    const leave = () => { if (held === null && over) { over = ''; draw(angle) } }
    canvas.addEventListener('pointerleave', leave)
    let shown=-1, active='', cooldown=0
    const tick = (now:number)=>{
      if(shown!==wanted.current){
        shown=wanted.current
        if(shown>=0) { picked=PLACES[shown%PLACES.length]![0];over='' }
      }
      if(visible && now-last>16 && (!reduced || active!==(picked||over) || held!==null)){
        const focus=picked||over
        if(active!==focus){active=focus;speed=0;cooldown=now+500}
        const place=PLACES.find(p=>p[0]===focus)
        const ease=reduced?1:.105
        if(held===null && place){
          angle+=((((-place[1]-angle)%360+540)%360)-180)*ease
          tilt+=(place[2]*Math.PI/180-tilt)*ease
        }else if(held===null && !reduced){
          speed*=.925
          angle+=speed*.65+(now>cooldown?Math.min(.08,(now-last)/1000)*6:0)
        }
        zoom+=((focus?1.95:1)-zoom)*ease
        last=now;draw(angle)
      }
      frame=requestAnimationFrame(tick)
    }
    // Rest when scrolled out of sight.
    const seen = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
    seen.observe(canvas)
    draw(angle); frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame); seen.disconnect()
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
    }
  }, [size, reduced])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, display: 'block', cursor: 'grab', touchAction: 'none' }} />
}
