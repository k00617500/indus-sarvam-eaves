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
// Fingers meet each other with a soft fold and a web of skin, as on a real hand.
vec2 finger(vec3 p,vec3 a,vec3 b,vec3 c,vec3 d,float r,vec2 palm){
  vec2 base=melt(bone(p,a,b,r*1.08,r*.90,.5,.7),palm,.045);
  vec2 rest=melt(bone(p,b,c,r*.92,r*.78,.7,.86),bone(p,c,d,r*.78,r*.60,.86,1.),.012);
  return melt(base,rest,.014);
}
vec2 hand(vec3 p){
  vec3 across=J[5]-J[17],side=normalize(across+vec3(1e-4)),w=J[0],e=J[21];
  // The palm is flatter than it is wide, so distances through it count for more.
  vec3 flat_=normalize(cross(J[5]-w,J[17]-w)+vec3(0.,0.,1e-4));
  vec3 q_=p+flat_*dot(p-w,flat_)*.3;
  vec3 i=J[5]+flat_*dot(J[5]-w,flat_)*.3,m=J[9]+flat_*dot(J[9]-w,flat_)*.3,r=J[13]+flat_*dot(J[13]-w,flat_)*.3,l=J[17]+flat_*dot(J[17]-w,flat_)*.3;
  vec3 wi=w+side*.052,wl=w-side*.048;
  vec2 palm=bone(q_,wi,i,.064,.052,.1,.5);
  palm=melt(palm,bone(q_,w+side*.018,m,.068,.054,.1,.5),.06);
  palm=melt(palm,bone(q_,w-side*.018,r,.068,.052,.1,.5),.06);
  palm=melt(palm,bone(q_,wl,l,.064,.045,.1,.5),.06);
  // The pad under the thumb and the softer one on the outer edge.
  palm=melt(palm,bone(q_,mix(wi,J[1],.6),mix(J[2],i,.25),.072,.042,.14,.4),.055);
  palm=melt(palm,bone(q_,wl,mix(w,l,.65),.062,.050,.12,.3),.05);
  // Forearm: a slim wrist that widens gently.
  vec3 low=mix(w,e,.5);
  vec2 arm=melt(bone(q_,wi*.85+w*.15,low+side*.026,.060,.060,.1,-.15),bone(q_,wl*.85+w*.15,low-side*.026,.058,.058,.1,-.15),.06);
  arm=melt(arm,bone(q_,low,e,.078,.096,-.15,-.45),.08);
  palm=melt(palm,arm,.06);
  // Webs between neighbouring fingers reach a quarter of the way up them.
  palm=melt(palm,bone(p,mix(J[5],J[6],.22),mix(J[9],J[10],.22),.017,.017,.6,.6),.035);
  palm=melt(palm,bone(p,mix(J[9],J[10],.22),mix(J[13],J[14],.22),.017,.017,.6,.6),.035);
  palm=melt(palm,bone(p,mix(J[13],J[14],.22),mix(J[17],J[18],.22),.016,.016,.6,.6),.035);
  vec2 thumb=melt(bone(p,mix(w,J[1],.7),J[2],.066,.049,.18,.55),palm,.07);
  thumb=melt(thumb,bone(p,J[2],J[3],.049,.042,.55,.8),.018);thumb=melt(thumb,bone(p,J[3],J[4],.043,.030,.8,1.),.012);
  // The web from the thumb to the first finger.
  thumb=melt(thumb,bone(p,mix(J[2],J[3],.15),mix(J[5],w,.25),.013,.02,.45,.4),.055);
  vec2 all=near(finger(p,J[5],J[6],J[7],J[8],.0455,palm),finger(p,J[9],J[10],J[11],J[12],.047,palm));
  all=near(all,finger(p,J[13],J[14],J[15],J[16],.044,palm));all=near(all,finger(p,J[17],J[18],J[19],J[20],.039,palm));
  return near(all,thumb);
}
// A thin shallow line in the skin from a to b.
float crease(vec3 p,vec3 a,vec3 b,float wide){vec3 d=b-a;float h=clamp(dot(p-a,d)/max(dot(d,d),1e-5),0.,1.);return (1.-smoothstep(0.,wide,length(p.xy-a.xy-d.xy*h)))*sin(3.14159*(h*.8+.1));}
float creases(vec3 p){
  vec3 w=J[0];
  // The lines of the palm bend, so each is two short pieces.
  vec3 heart=mix(mix(J[9],J[13],.5),w,.27),head=mix(J[9],w,.36),life=mix(mix(J[5],J[9],.6),w,.62);
  float c=max(crease(p,mix(J[17],w,.3),heart,.02),crease(p,heart,mix(mix(J[5],J[9],.4),w,.1),.018));
  c=max(c,max(crease(p,mix(J[5],w,.24),head,.019),crease(p,head,mix(J[13],w,.46),.02))*.85);
  c=max(c,max(crease(p,mix(J[5],w,.24),life,.022),crease(p,life,mix(w,J[9],.1),.022)));
  for(int f=0;f<4;f++){
    int k=5+f*4;vec3 a=f==0?J[6]:f==1?J[10]:f==2?J[14]:J[18],b=f==0?J[7]:f==1?J[11]:f==2?J[15]:J[19];
    vec3 from=f==0?J[5]:f==1?J[9]:f==2?J[13]:J[17],along=normalize(b-from+vec3(1e-4)),over=normalize(vec3(-along.y,along.x,0.)+vec3(1e-4))*.026;
    c=max(c,crease(p,a-over,a+over,.009)*.8);c=max(c,crease(p,b-over,b+over,.008)*.7);
  }
  return c;
}
vec3 ramp(float u){
  if(blue>.5){vec3 c=mix(vec3(.05,.22,1.),vec3(.10,.36,1.),smoothstep(-.3,.25,u));c=mix(c,vec3(.24,.47,1.),smoothstep(.3,.7,u));c=mix(c,vec3(.62,.75,1.),smoothstep(.68,.92,u));return mix(c,vec3(.97,.98,1.),smoothstep(.9,1.,u));}
  vec3 c=mix(vec3(.95,.94,.96),vec3(1.,.50,.38),smoothstep(-.12,.26,u));c=mix(c,vec3(.98,.60,.54),smoothstep(.3,.6,u));c=mix(c,vec3(.83,.63,.80),smoothstep(.55,.82,u));c=mix(c,vec3(.80,.74,.93),smoothstep(.74,.92,u));return mix(c,vec3(1.,.92,.93),smoothstep(.88,1.,u));
}
void main(){
  float z=deep.y,best=1e3,bz=z;bool hit=false;
  for(int i=0;i<56;i++){float d=hand(vec3(q,z)).x*.82;if(d<best){best=d;bz=z;}if(d<.0015){hit=true;break;}z-=max(d*.92,.0015);if(z<deep.x)break;}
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
  // Creases show only on the side that faces us.
  c=mix(c,c*(blue>.5?vec3(.55,.66,.92):vec3(.86,.55,.56)),creases(p)*smoothstep(.45,.85,n.z)*.24);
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
/** Long, slender fingers: each is drawn a little longer than it was measured, from its own knuckle. */
const slender = (hand: Drawn): Drawn => ({ ...hand, points: hand.points.map((pt, i) => {
  const base = i > 4 && i < 21 ? i - ((i - 5) % 4) : i === 3 || i === 4 ? 2 : -1
  if (base < 0 || base === i) return pt
  const from = hand.points[base]!, k = base === 2 ? 1.06 : 1.13
  return pt.map((v, a) => from[a]! + (v - from[a]!) * k) as typeof pt
}) })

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
  for (const p of hands.map(slender).map(place).sort((a, b) => a.deep[1] - b.deep[1])) {
    gl.uniform2f(at('half_'), ...p.half); gl.uniform2f(at('mid'), p.x, p.y); gl.uniform1f(at('scale'), p.scale); gl.uniform2f(at('deep'), ...p.deep)
    gl.uniform1f(at('px'), 1 / (p.scale * sharp)); gl.uniform1f(at('blue'), p.tone === 'blue' ? 1 : 0); gl.uniform3fv(at('J'), p.joints.flat())
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  out.clearRect(0, 0, w, h); out.drawImage(canvas, 0, 0, w, h, 0, 0, w, h)
  return true
}
