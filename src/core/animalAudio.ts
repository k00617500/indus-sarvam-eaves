import { wavOf } from './clip'
import type { Animal, Call } from './animals'

/** A piece of a call: a sound that slides from one pitch to another, or a breath of filtered noise. */
interface Bit { at: number; long: number; hz: number[]; loud?: number; wave?: OscillatorType; /** Shakes the pitch: how fast and how far. */ shake?: [number, number]; noise?: number; rough?: number }
const many = (n: number, f: (i: number) => Bit) => Array.from({ length: n }, (_, i) => f(i))
export const BITS: Record<Call, Bit[]> = {
  mimic: [{ at: 0, long: .16, hz: [900, 1500] }, { at: .2, long: .2, hz: [520, 700, 480], wave: 'sawtooth', loud: .5 }, { at: .45, long: .12, hz: [2200, 1700] }, { at: .6, long: .3, hz: [1200, 2100, 1300], shake: [28, 120] }],
  song: [{ at: 0, long: .18, hz: [2100, 2900] }, { at: .22, long: .3, hz: [2600, 2500], shake: [24, 300] }, { at: .58, long: .1, hz: [3200, 2400] }, { at: .7, long: .1, hz: [3200, 2400] }, { at: .82, long: .45, hz: [1800, 3000, 2200] }],
  koel: many(3, i => ({ at: i * .5, long: .4, hz: [650 + i * 90, 760 + i * 90, 1250 + i * 130] })),
  squawk: many(3, i => ({ at: i * .24, long: .19, hz: [900, 1500, 800], wave: 'sawtooth', loud: .5, rough: 90, noise: .25 })),
  trumpet: [{ at: 0, long: .9, hz: [330, 620, 700, 540], wave: 'sawtooth', loud: .6, rough: 55, noise: .2 }],
  rumble: [{ at: 0, long: 1.4, hz: [62, 78, 58], wave: 'sawtooth', loud: 1.6, rough: 16 }, { at: 0, long: 1.4, hz: [124, 150, 112], loud: 1, rough: 16 }],
  click: many(14, i => ({ at: i * .07 * (1 - i * .03), long: .018, hz: [5200, 2600], wave: 'square', loud: .55 })),
  whistle: [{ at: 0, long: .5, hz: [900, 2600, 1500, 3000] }, { at: .6, long: .35, hz: [2600, 1100, 2100] }],
  whoop: many(4, i => ({ at: i * .3, long: .24, hz: [260, 520, 300], loud: 1.1 })),
  bark: many(3, i => ({ at: i * .26, long: .12, hz: [620, 380], wave: 'sawtooth', loud: .8, noise: .4 })),
  giggle: many(8, i => ({ at: i * .13, long: .1, hz: [480 + i * 45, 820 + i * 40, 520], wave: 'triangle', loud: 1 })),
  roar: [{ at: 0, long: 1.3, hz: [110, 170, 80], wave: 'sawtooth', loud: 1.1, rough: 26, noise: .5 }],
  croak: many(3, i => ({ at: i * .34, long: .24, hz: [240, 190], wave: 'sawtooth', loud: .8, rough: 48, noise: .25 })),
  yip: many(4, i => ({ at: i * .16, long: .09, hz: [1300, 2200, 1500], wave: 'triangle' })),
  howl: [{ at: 0, long: 1.7, hz: [320, 620, 660, 640, 380], wave: 'triangle', loud: 1.1, shake: [5, 9] }],
  hoot: [0, .34, .52, .95, 1.35].map(at => ({ at, long: at === .34 ? .12 : .28, hz: [330, 310], loud: 1.3 })),
  whale: [{ at: 0, long: 1.1, hz: [180, 420, 240], loud: 1.2, shake: [6, 10] }, { at: 1.15, long: .9, hz: [600, 260, 340], loud: 1 }],
  laugh: many(9, i => ({ at: i * .12, long: .1, hz: [420 + (i % 5) * 60, 720 + (i % 5) * 60, 480], wave: 'sawtooth', loud: .6, rough: 60 })),
  trill: [{ at: 0, long: 1.5, hz: [2600, 1500, 500, 160], shake: [13, 60] }],
  bray: many(4, i => ({ at: i * .3, long: .24, hz: [420, 560, 380], wave: 'sawtooth', loud: .55, rough: 70, noise: .15 })),
  chatter: many(9, i => ({ at: i * .085, long: .05, hz: [1700 + (i % 3) * 300, 1100], wave: 'square', loud: .35, noise: .2 })),
  bleat: many(3, i => ({ at: i * .42, long: .34, hz: [520, 640, 560], wave: 'sawtooth', loud: .5, shake: [17, 45] })),
  bellow: many(3, i => ({ at: i * .6, long: .5, hz: [70 + i * 8, 120, 64], wave: 'sawtooth', loud: 1.5, rough: 22, noise: .35 })),
  wail: many(2, i => ({ at: i * .65, long: .55, hz: [620, 1050, 700], wave: 'triangle', shake: [7, 20] })),
}

export function animalWave(animal:Animal){
  const rate=24000, bits=BITS[animal.call]
  const samples=new Float32Array(Math.ceil(rate*Math.max(...bits.map(b=>b.at+b.long)))+1)
  for(const b of bits){
    let phase=0
    for(let i=0;i<b.long*rate;i++){
      const t=i/rate,u=t/b.long,x=u*(b.hz.length-1),j=Math.floor(x)
      const hz=b.hz[j]!*(1-x+j)+(b.hz[j+1]??0)*(x-j)
      phase+=2*Math.PI*(hz*animal.pitch+(b.shake?b.shake[1]*Math.sin(2*Math.PI*t*b.shake[0]):0))/rate
      const gain=Math.min(1,u*8,(1-u)*4)*(b.loud??1)*(.8+.2*Math.cos(t*2*Math.PI*(b.rough??0)))
      const voice=Math.sin(phase)+(b.wave?.startsWith('s')?.22*Math.sin(phase*3):0)+(b.noise??0)*(Math.random()*2-1)
      const at=Math.round(rate*b.at)+i
      samples[at]=Math.tanh(samples[at]!+.38*gain*voice)
    }
  }
  return wavOf(samples,rate)
}
