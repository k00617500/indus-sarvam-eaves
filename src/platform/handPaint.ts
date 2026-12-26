import { place, type Drawn } from '../core/handModel'

/**
 * Hands as one soft solid: every bone is a tapered capsule, the capsules melt into each other at the palm,
 * and the light and colour are worked out for each pixel. One WebGL canvas paints for the whole page.
 */
const VERTEX = 'attribute vec2 at;uniform vec2 half_,mid,view;uniform float scale;varying vec2 q;void main(){q=at*half_;vec2 p=mid+vec2(q.x,-q.y)*scale;gl_Position=vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0.,1.);}'
const FRAGMENT = `precision highp float;
varying vec2 q;uniform vec3 J[22];uniform vec2 deep;uniform float px;uniform float blue;
// Distance to a capsule that gets thinner, and how far along the arm and hand that place is (0 wrist, 1 fingertip).
vec2 bone(vec3 p,vec3 a,vec3 b,float ra,float rb,float ua,float ub){vec3 d=b-a;float h=clamp(dot(p-a,d)/max(dot(d,d),1e-5),0.,1.);return vec2(length(p-a-d*h)-mix(ra,rb,h),mix(ua,ub,h));}
vec2 melt(vec2 a,vec2 b,float k){float h=clamp(.5+.5*(b.x-a.x)/k,0.,1.);return vec2(mix(b.x,a.x,h)-k*h*(1.-h),mix(b.y,a.y,h));}
vec2 near(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 finger(vec3 p,vec3 a,vec3 b,vec3 c,vec3 d,float r,vec2 palm){
  vec2 base=melt(bone(p,a,b,r*1.12,r,.5,.7),palm,.055);
  vec2 rest=melt(bone(p,b,c,r,r*.93,.7,.86),bone(p,c,d,r*.93,r*.78,.86,1.),.004);
  return melt(base,rest,.004);
}
vec2 hand(vec3 p){
  vec3 side=normalize(J[5]-J[17]+vec3(1e-4))*.085,w=J[0],e=J[21];
  vec2 palm=bone(p,w+side*.75,J[5],.078,.06,.12,.5);
  palm=melt(palm,bone(p,w+side*.25,J[9],.08,.062,.12,.5),.06);
  palm=melt(palm,bone(p,w-side*.25,J[13],.08,.06,.12,.5),.06);
  palm=melt(palm,bone(p,w-side*.7,J[17],.078,.056,.12,.5),.06);
  palm=melt(palm,bone(p,J[5],J[17],.056,.052,.5,.5),.04);
  palm=melt(palm,bone(p,w+side*.45,e+side*.5,.082,.092,.12,-.4),.07);
  palm=melt(palm,bone(p,w-side*.45,e-side*.5,.08,.09,.12,-.4),.07);
  vec2 thumb=melt(bone(p,mix(w,J[1],.6),J[2],.078,.062,.2,.55),palm,.09);
  thumb=melt(thumb,bone(p,J[2],J[3],.06,.056,.55,.8),.03);thumb=melt(thumb,bone(p,J[3],J[4],.056,.043,.8,1.),.014);
  vec2 all=near(finger(p,J[5],J[6],J[7],J[8],.054,palm),finger(p,J[9],J[10],J[11],J[12],.056,palm));
  all=near(all,finger(p,J[13],J[14],J[15],J[16],.053,palm));all=near(all,finger(p,J[17],J[18],J[19],J[20],.046,palm));
  return near(all,thumb);
}
vec3 ramp(float u){
  if(blue>.5){vec3 c=mix(vec3(.05,.22,1.),vec3(.10,.36,1.),smoothstep(-.3,.25,u));c=mix(c,vec3(.24,.47,1.),smoothstep(.3,.7,u));c=mix(c,vec3(.62,.75,1.),smoothstep(.68,.92,u));return mix(c,vec3(.97,.98,1.),smoothstep(.9,1.,u));}
  vec3 c=mix(vec3(.95,.94,.96),vec3(1.,.50,.38),smoothstep(-.12,.26,u));c=mix(c,vec3(.98,.57,.52),smoothstep(.3,.55,u));c=mix(c,vec3(.76,.62,.88),smoothstep(.5,.78,u));c=mix(c,vec3(.80,.74,.94),smoothstep(.78,.9,u));return mix(c,vec3(1.,.93,.94),smoothstep(.87,1.,u));
}
void main(){
  float z=deep.y,best=1e3,bz=z;bool hit=false;
  for(int i=0;i<56;i++){float d=hand(vec3(q,z)).x;if(d<best){best=d;bz=z;}if(d<.0015){hit=true;break;}z-=max(d*.92,.0015);if(z<deep.x)break;}
  float cover=hit?1.:1.-smoothstep(0.,px*1.3,best);
  if(cover<=0.)discard;
  vec3 p=vec3(q,bz);vec2 e=vec2(.004,-.004);
  vec3 n=normalize(e.xyy*hand(p+e.xyy).x+e.yyx*hand(p+e.yyx).x+e.yxy*hand(p+e.yxy).x+e.xxx*hand(p+e.xxx).x);
  float u=hand(p).y;
  // Folds and places between fingers get less light.
  float shut=clamp(.35+.65*(hand(p+n*.05).x/.05*.5+hand(p+n*.12).x/.12*.5),0.,1.);
  vec3 light=normalize(vec3(-.55,.6,.62));
  float lit=smoothstep(-.35,.95,dot(n,light)),edge=pow(1.-clamp(n.z,0.,1.),1.6);
  vec3 c=ramp(u);
  if(blue>.5){c=mix(c*vec3(.35,.5,.86),c,smoothstep(.0,.5,lit));c=mix(c,vec3(.95,.97,1.),smoothstep(.42,.95,lit)*.9);c=mix(c*vec3(.2,.34,.8),c,shut);}
  else{c=mix(c*vec3(.86,.52,.62),c,smoothstep(.0,.55,lit));c=mix(c,vec3(1.,.965,.955),smoothstep(.62,1.,lit)*.6);c=mix(c*vec3(.80,.36,.42),c,shut);c=mix(c,vec3(.55,.70,1.),edge*smoothstep(-.1,.8,n.x)*.75);c=mix(c,vec3(1.,.42,.42),edge*smoothstep(.1,.9,-n.y)*.35);}
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.035;
  cover*=smoothstep(-.4,-.12,u);
  gl_FragColor=vec4(clamp(c,0.,1.)*cover,cover);
}`

interface Painter { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; ready: boolean; at: (name: string) => WebGLUniformLocation | null }
let painter: Painter | null | undefined
/** What every canvas still has to paint. One is painted per frame, the ones on screen longest first, so a page full of hands never stops the page. */
const waiting = new Set<() => void>()
let turning = false
function turn() {
  if (turning || !waiting.size) return
  turning = true
  requestAnimationFrame(() => {
    turning = false
    if (!canPaint()) { const all = [...waiting]; waiting.clear(); return all.forEach(tell => tell()) }
    if (!painter!.ready) return
    const next = [...waiting][0]!
    waiting.delete(next); next(); turn()
  })
}
function begin(): Painter | null {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: false })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s) }
  // Preparing the picture program can take over a second. It is done beside the page, so nothing freezes meanwhile.
  const beside = gl.getExtension('KHR_parallel_shader_compile')
  gl.linkProgram(program)
  const known = new Map<string, WebGLUniformLocation | null>()
  const made: Painter = { gl, canvas, ready: false, at: name => { if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name)); return known.get(name)! } }
  const look = () => {
    if (beside && !gl.isContextLost() && !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)) return void setTimeout(look, 30)
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) { setUp(gl, program); made.ready = true } else if (painter === made) painter = null
    if (painter === made || !painter) turn()
  }
  setTimeout(look, 0)
  return made
}
function setUp(gl: WebGLRenderingContext, program: WebGLProgram) {
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const spot = gl.getAttribLocation(program, 'at'); gl.enableVertexAttribArray(spot); gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
}
/** Calls back once, in its own frame, when the painter is ready or has turned out not to work here. */
export function whenReady(tell: () => void): () => void {
  waiting.add(tell); canPaint(); turn()
  return () => { waiting.delete(tell) }
}
/** False when this browser cannot paint in 3D. */
export function canPaint(): boolean {
  if (typeof document === 'undefined') return false
  if (painter === undefined || painter?.gl.isContextLost()) painter = begin()
  return !!painter
}
/** Paints the hands into a canvas on the page. The farther hand goes first. */
/** False when nothing could be painted yet. */
export function paintHands(target: HTMLCanvasElement, hands: readonly Drawn[], width: number, height: number, sharp: number): boolean {
  const out = target.getContext('2d')
  if (!canPaint() || !painter!.ready || !out) return false
  const { gl, canvas, at } = painter!, w = Math.max(1, Math.round(width * sharp)), h = Math.max(1, Math.round(height * sharp))
  if (target.width !== w || target.height !== h) { target.width = w; target.height = h }
  if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(w, canvas.width); canvas.height = Math.max(h, canvas.height) }
  gl.viewport(0, canvas.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(at('view'), width, height)
  for (const p of hands.map(place).sort((a, b) => a.deep[1] - b.deep[1])) {
    gl.uniform2f(at('half_'), ...p.half); gl.uniform2f(at('mid'), p.x, p.y); gl.uniform1f(at('scale'), p.scale); gl.uniform2f(at('deep'), ...p.deep)
    gl.uniform1f(at('px'), 1 / (p.scale * sharp)); gl.uniform1f(at('blue'), p.tone === 'blue' ? 1 : 0); gl.uniform3fv(at('J'), p.joints.flat())
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  out.clearRect(0, 0, w, h); out.drawImage(canvas, 0, 0, w, h, 0, 0, w, h)
  return true
}
