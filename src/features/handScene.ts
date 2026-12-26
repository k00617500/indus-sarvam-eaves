import { Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer } from 'three'
import type { Points } from '../core/signs'
import { fleshed, type Frame } from '../core/handBody'

/** One soft hand from its 21 joints: tapered fingers melted into a full palm, and a wrist that fades out. Up to two hands. */
const FRAG = `precision highp float;
uniform vec2 size, middle; uniform float zoom, time; uniform int hands; uniform vec4 j[42]; uniform vec4 arm[2]; uniform vec4 ball[2]; uniform vec2 tone;
float cone(vec3 p, vec4 a, vec4 b, out float h) { vec3 d = b.xyz - a.xyz; h = clamp(dot(p - a.xyz, d) / max(dot(d, d), 1e-5), 0., 1.); return length(p - a.xyz - d * h) - mix(a.w, b.w, h); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k / 6.; }
float hand(vec3 p, int n, float u) {
  float away = length(p - ball[n].xyz) - ball[n].w; if (away > .12 * u) return away;
  int o = n * 21; float h; vec4 w = vec4(j[o].xyz, .104 * u);
  float palm = cone(p, w, arm[n], h);
  for (int i = 0; i < 4; i++) { vec4 k = j[o + 5 + i * 4]; palm = melt(palm, cone(p, vec4(w.xyz, .084 * u), vec4(k.xyz, k.w * 1.12), h), .13 * u); }
  palm = melt(palm, cone(p, vec4(j[o + 5].xyz, .064 * u), vec4(j[o + 17].xyz, .056 * u), h), .09 * u);
  palm = melt(palm, cone(p, vec4(w.xyz, .08 * u), vec4(j[o + 1].xyz, .098 * u), h), .12 * u);
  palm = melt(palm, cone(p, vec4(mix(j[o + 1].xyz, j[o + 2].xyz, .45), .066 * u), vec4(mix(w.xyz, j[o + 5].xyz, .72), .058 * u), h), .11 * u);
  float all = palm;
  for (int f = 0; f < 5; f++) {
    int b = o + 1 + f * 4; vec3 c = (j[b + 1].xyz + j[b + 2].xyz) * .5;
    float d = min(cone(p, j[b], j[b + 1], h), min(cone(p, j[b + 1], j[b + 2], h), cone(p, j[b + 2], j[b + 3], h)));
    float root = smoothstep(.05, .17, length(p - j[b].xyz) / u);
    all = melt(all, melt(palm, d, mix(f == 0 ? .13 : .09, .012, root) * u), .006 * u);
  }
  return all;
}
float unit(int n) { return j[n * 21].w; }
// The loops start at a number that is only known while drawing (always 0). It keeps Windows from copying the hand into every place it is used, which froze the page for seconds.
int zero; int who;
float scene(vec3 p) { float d = 9.; for (int n = zero; n < 2; n++) { if (n >= hands) break; float h = hand(p, n, unit(n)); if (h < d) { d = h; who = n; } } return d; }
/** How far along the hand a place is: below 0 on the wrist, .45 at the knuckles, 1 at the fingertips. */
float along(vec3 p, int n) {
  int o = n * 21; float u = unit(n), h, sum = 0., all = 1e-6, d, w;
  d = cone(p, vec4(j[o].xyz, .098 * u), arm[n], h); w = exp(-28. * d / u); sum += w * -.5 * h; all += w;
  for (int i = 0; i < 4; i++) { d = cone(p, vec4(j[o].xyz, .08 * u), vec4(j[o + 5 + i * 4].xyz, .07 * u), h); w = exp(-28. * d / u); sum += w * h * .45; all += w; }
  for (int f = 0; f < 5; f++) for (int i = 0; i < 3; i++) { int b = o + 1 + f * 4 + i; d = cone(p, j[b], j[b + 1], h); w = exp(-28. * d / u); float k = (float(i) + h) / 3.; sum += w * (f == 0 ? .22 + .78 * k : .45 + .55 * k); all += w; }
  return sum / all;
}
vec3 coral(float s) {
  vec3 c = mix(vec3(.90, .93, .98), vec3(1., .86, .80), smoothstep(-.3, .02, s));
  c = mix(c, vec3(1., .50, .38), smoothstep(.0, .24, s)); c = mix(c, vec3(.98, .52, .50), smoothstep(.26, .46, s));
  c = mix(c, vec3(.74, .62, .92), smoothstep(.44, .72, s)); return mix(c, vec3(1., .90, .95), smoothstep(.74, 1., s));
}
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - .5; }
void main() {
  zero = min(0, int(time)); who = 0;
  float px = 1. / zoom; vec2 at = middle + (gl_FragCoord.xy - size * .5) * px;
  float front = -9., back = 9.;
  for (int n = 0; n < 2; n++) { if (n >= hands) break; vec2 d = at - ball[n].xy; float r = ball[n].w + px * 2., q = r * r - dot(d, d); if (q > 0.) { q = sqrt(q); front = max(front, ball[n].z + q); back = min(back, ball[n].z - q); } }
  if (front < back) discard;
  float z = front, near = 9., d; vec3 p = vec3(at, z), best = p;
  for (int i = zero; i < 64; i++) { p = vec3(at, z); d = scene(p); if (d < near) { near = d; best = p; } if (d < px * .1 || z < back) break; z -= d * .92; }
  float cover = 1. - smoothstep(0., px * 1.4, near); if (cover <= 0.) discard;
  p = best; for (int i = zero; i < 3; i++) p.z -= scene(p) * step(near, px * .1);
  int n = who; float u = unit(n);
  vec3 N = vec3(0.); for (int i = zero; i < 4; i++) { vec3 e = i == 0 ? vec3(1., -1., -1.) : i == 1 ? vec3(-1., -1., 1.) : i == 2 ? vec3(-1., 1., -1.) : vec3(1.); N += e * scene(p + e * .012 * u); } N = normalize(N);
  float open = 1.; for (int i = zero + 1; i <= 3; i++) { float r = float(i) * .035 * u; open -= max(0., r - scene(p + N * r)) / r * .3; } open = clamp(open, 0., 1.);
  float s = along(p, n), key = dot(N, normalize(vec3(-.55, .62, .62))), lit = smoothstep(-.55, 1., key), face = max(N.z, 0.), side = pow(1. - face, 2.2);
  float drift = .05 * sin(p.x / u * 3. + p.y / u * 2. + time * .7);
  vec3 a = coral(s + drift + .10 * key);
  a *= mix(vec3(.60, .42, .62), vec3(1.05, 1.02, 1.02), lit); a = mix(a, vec3(1., .95, .94), pow(lit, 5.) * .5); a = mix(a, vec3(.50, .68, 1.), side * (1. - lit) * .75);
  float sheen = smoothstep(.36, .97, lit + drift * .8 + .10 * (s - .5));
  vec3 b = mix(vec3(.01, .10, .72), vec3(.05, .34, 1.), smoothstep(.0, .42, lit)); b = mix(b, vec3(.62, .80, 1.), smoothstep(.0, .6, sheen)); b = mix(b, vec3(.98, .99, 1.), smoothstep(.45, 1., sheen)); b = mix(b, vec3(.10, .42, 1.), side * .5);
  vec3 c = mix(a, b, n == 0 ? tone.x : tone.y);
  c *= mix(mix(vec3(.38, .16, .34), vec3(.02, .06, .42), n == 0 ? tone.x : tone.y), vec3(1.), pow(open, .8)); c += grain(gl_FragCoord.xy) * .035;
  float fade = 1. - smoothstep(-.44, -.12, s) ; gl_FragColor = vec4(clamp(c, 0., 1.), cover * (1. - fade));
}`

export interface Shown { points: Points; /** 0 is coral to lilac, 1 is blue to white. */ tone: number }
/** One three.js picture of hands, drawn again only when something changes. */
export function handScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(1)
  // Three.js only writes a note when a driver refuses the drawing program. Here it is an error, so the flat hands take over.
  let broken = false
  renderer.debug.onShaderError = () => { broken = true }
  const fill = (n: number) => Array.from({ length: n }, () => new Vector4())
  const uniforms = { size: { value: new Vector2() }, middle: { value: new Vector2() }, zoom: { value: 1 }, time: { value: 0 }, hands: { value: 0 }, j: { value: fill(42) }, arm: { value: fill(2) }, ball: { value: fill(2) }, tone: { value: new Vector2() } }
  const material = new ShaderMaterial({ uniforms, transparent: true, blending: NoBlending, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG })
  const plane = new PlaneGeometry(2, 2), scene = new Scene().add(new Mesh(plane, material)), camera = new OrthographicCamera(), v = new Vector3()
  // The browser prepares the drawing program on the side, so the page stays usable meanwhile.
  const ready = Promise.race([renderer.compileAsync(scene, camera), new Promise<never>((_, stop) => canvas.addEventListener('webglcontextlost', () => stop(new Error('The drawing surface was lost.')), { once: true }))])
  ready.catch(() => {})
  return {
    ready,
    resize(w: number, h: number) { renderer.setSize(w, h, false); uniforms.size.value.set(w, h) },
    /** Draws hands inside a frame, turned by hand: `yaw` and `pitch` in radians around the middle of the frame. */
    draw(hands: readonly Shown[], frame: Frame, yaw = 0, pitch = 0, time = 0) {
      const { x: w, y: h } = uniforms.size.value
      uniforms.zoom.value = Math.min(w / frame.wide, h / frame.tall); uniforms.middle.value.set(0, 0); uniforms.time.value = time; uniforms.hands.value = Math.min(2, hands.length)
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
      const put = (p: readonly number[], ahead: number) => { const x = p[0]! - frame.x, y = frame.y - p[1]!, z = ahead - p[2]!, x1 = x * cy + z * sy, z1 = z * cy - x * sy; return v.set(x1, y * cp - z1 * sp, y * sp + z1 * cp) }
      hands.slice(0, 2).forEach(({ points, tone }, n) => {
        const body = fleshed(points), ahead = n === 0 && hands.length > 1 ? body.unit * .16 : 0
        body.joints.forEach(([x, y, z, r], i) => { put([x, y, z], ahead); uniforms.j.value[n * 21 + i]!.set(v.x, v.y, v.z, r) })
        put(body.arm, ahead); uniforms.arm.value[n]!.set(v.x, v.y, v.z, .1 * body.unit)
        const all = [...uniforms.j.value.slice(n * 21, n * 21 + 21), uniforms.arm.value[n]!], mid = (k: 'x' | 'y' | 'z') => (Math.min(...all.map(p => p[k])) + Math.max(...all.map(p => p[k]))) / 2, x = mid('x'), y = mid('y'), z = mid('z')
        uniforms.ball.value[n]!.set(x, y, z, Math.max(...all.map(p => Math.hypot(p.x - x, p.y - y, p.z - z))) + .12 * body.unit)
        if (n) uniforms.tone.value.y = tone; else uniforms.tone.value.x = tone
      })
      renderer.render(scene, camera)
      if (broken) throw new Error('This device cannot draw the 3D hand.')
    },
    end() { plane.dispose(); material.dispose(); renderer.dispose(); renderer.forceContextLoss() },
  }
}
