import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer } from 'three'
import type { Animal } from '../core/animals'
import { shapeOf } from '../core/shapes'

const MOST = 26
/** One soft body: rounded limbs melted together, coloured by a gradient that flows over the surface. */
const FRAG = `precision highp float;
uniform vec2 size; uniform float tiger; uniform float time, turn, nod, wake, hue; uniform int count, dark; uniform vec4 a[${MOST}], b[${MOST}]; uniform vec4 eye; uniform vec3 look;
float limb(vec3 p, vec4 a, vec4 b) { vec3 d = b.xyz - a.xyz; float h = clamp(dot(p - a.xyz, d) / max(dot(d, d), 1e-5), 0., 1.); return length(p - a.xyz - d * h) - mix(a.w, b.w, h); }
float body(vec3 p) {
  p.z = sqrt(p.z * p.z + .0004); float d = 9.;
  for (int i = 0; i < ${MOST}; i++) { if (i >= count) break; float e = limb(p, a[i], b[i]), k = .1, h = max(k - abs(d - e), 0.) / k; d = min(d, e) - h * h * k * .25; }
  return d;
}
vec3 heat(float t) {
  t = clamp(t, 0., 1.);
  vec3 c = mix(vec3(.03, .02, .42), vec3(.05, .16, 1.), smoothstep(0., .22, t));
  c = mix(c, vec3(.12, .72, 1.), smoothstep(.22, .42, t)); c = mix(c, vec3(.55, 1., .82), smoothstep(.42, .54, t));
  c = mix(c, vec3(1., .82, .22), smoothstep(.54, .66, t)); c = mix(c, vec3(1., .36, .04), smoothstep(.66, .8, t));
  return mix(c, vec3(1., .1, .36), smoothstep(.84, 1., t));
}
mat3 spin() { float c = cos(turn), s = sin(turn), n = cos(nod), m = sin(nod); return mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., n, m, 0., -m, n); }
void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
  float breath = 1. + .012 * sin(time * 2.) + .05 * wake * sin(time * 26.);
  mat3 m = spin(); vec3 ro = m * vec3(0., 0., look.z), rd = m * normalize(vec3(uv * .40, -1.));
  ro += vec3(look.xy, 0.); float t = look.z - 2.1, d = 1.; bool hit = false; float near = 9.;
  for (int i = 0; i < 64; i++) { vec3 p = ro + rd * t; p.y /= breath; d = body(p); near = min(near, d); if (d < .0016) { hit = true; break; } t += d * .92; if (t > look.z + 2.1) break; }
  if (!hit) { float edge = 1. - smoothstep(0., .012, near); gl_FragColor = vec4(heat(.36) * edge, edge * .8); return; }
  vec3 p = ro + rd * t; vec2 e = vec2(.0025, 0.);
  vec3 n = normalize(vec3(body(p + e.xyy) - body(p - e.xyy), body(p + e.yxy) - body(p - e.yxy), body(p + e.yyx) - body(p - e.yyx)));
  float face = max(0., dot(n, -rd));
  float flow = .5 + .5 * sin(p.x * 2.3 - p.y * 1.7 + time * .55 + hue) * cos(p.y * 2.1 + p.x * .8 - time * .38 + hue * 1.7);
  float low = .5 - .5 * n.y;
  vec3 c = heat(.12 + .56 * flow * (.45 + .75 * low) + .24 * low * face + .1 * wake);
  if (dark < count) {
    vec3 w = p; w.z = sqrt(w.z * w.z + .0004); float pale = 9., deep = 9.;
    for (int i = 0; i < ${MOST}; i++) { if (i >= count) break; float e = limb(w, a[i], b[i]); if (i < dark) pale = min(pale, e); else deep = min(deep, e); }
    c = mix(mix(vec3(.04, .05, .3), vec3(.1, .2, .9), face * flow), mix(c, vec3(.86, .95, 1.), .62), smoothstep(-.012, .03, deep - pale));
  }
  c = mix(c, vec3(.42, .86, 1.), pow(1. - face, 2.6) * .85);
  c += .16 * pow(max(0., dot(n, normalize(m * vec3(-.4, .7, .8)))), 12.);
  vec3 q = p; q.z = abs(q.z); float s = length((q - eye.xyz) / vec3(1., 1.12, 1.)) - eye.w * 1.25;
  c = mix(vec3(.01, .01, .03), c, smoothstep(-.004, .012, s));
  c += vec3(1.) * (1. - smoothstep(.0, .012, length(q - eye.xyz - vec3(-.35, .45, .75) * eye.w) - eye.w * .24)) * step(s, .03);
  if (tiger > .5) {
    float stripe = smoothstep(.65,.89,cos(35.*p.y + 4.*sin(5.*p.x) + 6.*p.z)) * smoothstep(.04,.24,abs(p.x));
    c = mix(c, vec3(.04,.03,.12), stripe * .87);
  }
  gl_FragColor = vec4(pow(c, vec3(.92)), 1.);
}`

/** One small three.js picture of an animal. It can be drawn again at any time and turned by hand. */
export function creature(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  const blank = () => Array.from({ length: MOST }, () => new Vector4())
  const uniforms = { tiger: { value: 0 }, size: { value: new Vector2() }, time: { value: 0 }, turn: { value: 0 }, nod: { value: 0 }, wake: { value: 0 }, hue: { value: 0 }, count: { value: 0 }, dark: { value: MOST }, a: { value: blank() }, b: { value: blank() }, eye: { value: new Vector4() }, look: { value: new Vector3() } }
  const material = new ShaderMaterial({ uniforms, transparent: true, depthTest: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG })
  const plane = new PlaneGeometry(2, 2), scene = new Scene().add(new Mesh(plane, material)), camera = new OrthographicCamera()
  return {
    uniforms,
    show(animal: Animal) {
      const { limbs, eye, look, dark = MOST } = shapeOf(animal)
      uniforms.tiger.value = animal.id === 'tiger' ? 1 : 0
      uniforms.dark.value = dark
      limbs.slice(0, MOST).forEach(([ax, ay, az, ra, bx, by, bz, rb], i) => { uniforms.a.value[i]!.set(ax, ay, az, ra); uniforms.b.value[i]!.set(bx, by, bz, rb) })
      uniforms.count.value = Math.min(MOST, limbs.length); uniforms.eye.value.set(...eye); uniforms.look.value.set(...look)
      uniforms.hue.value = [...animal.id].reduce((n, l) => n + l.charCodeAt(0), 0) % 7
    },
    resize(px: number) { renderer.setPixelRatio(1); renderer.setSize(px, px, false); uniforms.size.value.set(px, px) },
    draw() { renderer.render(scene, camera) },
    end() { plane.dispose(); material.dispose(); renderer.dispose(); renderer.forceContextLoss() },
  }
}
