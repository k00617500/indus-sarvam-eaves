import numpy as np, sys
from PIL import Image
S=288; c=S/2; R=S*0.40
y,x=np.mgrid[0:S,0:S].astype(np.float32)
dx,dy=(x-c)/R,(y-c)/R; r=np.hypot(dx,dy); th=np.degrees(np.arctan2(-dy,dx))%360
def rgb(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)/255
def sm(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def ang(a,w): d=np.abs((th-a+180)%360-180); return np.exp(-(d/w)**2)
def blob(px,py,sx,sy,rot=0):
    ca,sa=np.cos(rot),np.sin(rot); u=(dx-px)*ca+(dy-py)*sa; v=-(dx-px)*sa+(dy-py)*ca
    return np.exp(-((u/sx)**2+(v/sy)**2))
def orb(core,body,rim,hot,cool):
    core,body,rim,hot,cool=map(rgb,(core,body,rim,hot,cool))
    img=np.zeros((S,S,3),np.float32)
    def mix(m,col): 
        m=np.clip(m,0,1)[...,None]; img[:]=img*(1-m)+col*m
    def add(m,col): img[:]=1-(1-img)*(1-np.clip(m,0,1)[...,None]*col)
    img[:]=core
    mix(np.exp(-((dx+.05)**2+(dy+.12)**2)/.34),body)          # saturated heart
    mix(sm(.45,1.0,r)*.55,body*.75+rim*.25)
    mix(blob(.12,.52,.55,.38)*.85,core*.35)                   # deep shadow low
    mix(blob(-.18,-.45,.2,.16,.6)*.9,core*.2)                 # dark window upper left
    # warm light fanning along the upper right, broken into soft rays
    band=sm(.45,.72,r)*(1-sm(.97,1.0,r))
    rays=0.45+0.55*(0.5+0.5*np.sin(np.radians(th*14+8*np.sin(np.radians(th*3)))))**1.5
    add(band*rays*(ang(78,34)+ang(32,22)*.9)*.95,hot)
    add(band*(ang(92,9)+ang(62,8)+ang(20,10))*.75,hot*.55+.45)
    add(band*(ang(128,20)*.7+ang(345,30)*.55),rim)
    add(band*(ang(160,14)+ang(108,6))*.55,cool)
    # faint spokes from the middle
    add(sm(.1,.7,r)*(1-sm(.9,1,r))*(0.5+0.5*np.cos(np.radians(th*11)))**6*.10,rim)
    # glass facets and reflections
    add(blob(-.38,-.34,.11,.08,.7)*.6,cool*.4+.6)
    add(blob(-.55,-.5,.2,.07,-.75)*.45,rim)
    add(np.exp(-((r-.84)/.035)**2)*ang(232,22)*.85,cool*.3+.7)
    add(np.exp(-((r-.74)/.05)**2)*ang(200,16)*.35,rim*.5+.5)
    add(np.exp(-((r-.9)/.06)**2)*ang(300,40)*.3,rim)
    # thin bright skin
    add(np.exp(-((r-.975)/.016)**2)*(.55+.45*(ang(70,70)+ang(285,50)+ang(200,40))),rim*.55+.45)
    add(np.exp(-((r-.93)/.05)**2)*.45,rim)
    inside=1-sm(.985,1.012,r)
    halo=np.exp(-((np.maximum(r-1,0))/.09)**2)*.42*(1-inside)
    a=np.clip(inside+halo,0,1)
    out=np.where(inside[...,None]>0, img, rim)
    out=out*inside[...,None]+rim*(1-inside[...,None])
    return Image.fromarray((np.dstack([out,a])*255+.5).astype(np.uint8),'RGBA').resize((192,192),Image.LANCZOS)
# core, body, rim, warm light, cool light
P=[('160b4a','3a16c8','d65cf0','ffb45c','6cb8ff'), ('04243a','0a78b8','45e0e8','d9ff7a','7aa2ff'),
   ('3a0620','b3134e','ff6b9a','ffc857','b58cff'), ('05301f','0b8f5a','52f0b0','fff07a','5cc8ff'),
   ('2b1200','b04a06','ffa640','fff2a0','ff5c8a'), ('0b1244','1f3fd6','6f9bff','ff8fd0','63f0e0'),
   ('32063a','8d12a8','ff70d8','ffd27a','7ae0ff'), ('06282c','0a7f86','7ff5d2','ff9d6c','8fb8ff')]
import os; os.makedirs(sys.argv[1],exist_ok=True)
for i,p in enumerate(P): orb(*p).save(f'{sys.argv[1]}/{i}.png')
sheet=Image.new('RGB',(192*4,192*2),'black')
for i in range(8):
    o=Image.open(f'{sys.argv[1]}/{i}.png'); sheet.paste(o,(192*(i%4),192*(i//4)),o)
sheet.resize((1536,768)).save('/tmp/orb/sheet.png')
