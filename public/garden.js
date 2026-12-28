(()=>{
const defs=['berry:fefc99 ff8750 ff2b92 941066 18063f','leaf:ffdb34 c9fc24 11945e 003429 000709','azure:ffe668 ff29b8 24dfff 1035ff 0b0089 020420','petal:ffe2c6 ff91dc ff1a63 ff5c00 c11900','night:0a0230 2026ff 16eaff f852be fcf98c','plume:ffddb7 fffc66 ff4181 ef18ff 03eaff 1504cf','green:001608 00a268 c3fc3d 007044 000805'].map(x=>{let [k,s]=x.split(':'),a=s.split(' ');return '<linearGradient id="ev'+k+'" x1="0" y1="0" x2="'+(['green','night'].includes(k)?1:.22)+'" y2="'+(['green','night'].includes(k)?0:1)+'">'+a.map((c,i)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'}).join('')
const leaf='<path d="M0 0C-35 -40 -19 -87 -49 -135C16 -104 11 -45 0 0Z" fill="url(#evleaf)"/><path d="M0 0Q-6 -95 -43 -127" fill="none" stroke="#fb415d" stroke-width="1.6"/>'
const crown=Array.from({length:7},(_,i)=>'<g transform="rotate('+(i-3)*11+')"><path d="M0 0Q-6 -29 0 -76 Q6 -27 0 0" fill="url(#evplume)"/><path d="M0 -60Q-21 -73 0 -97Q21 -73 0 -60" fill="url(#evplume)"/><ellipse cy="-77" rx="4" ry="7" fill="#180354"/></g>').join('')
const bloom=Array.from({length:7},(_,i)=>'<g transform="rotate('+(i-3)*25+')"><path class="petal" d="M0 0Q-43 -23 0 -84Q43 -23 0 0" fill="url(#evpetal)"/></g>').join('')
const rays=Array.from({length:21},(_,i)=>'<path transform="rotate('+(i-10)*8+')" d="M-8 -17Q-3 -29 0 -67Q3 -29 8 -17" fill="url(#evleaf)"/>').join('')
const stars=Array.from({length:21},(_,i)=>'<g transform="rotate('+(i*17+3)+' 300 300) translate(300 '+(25+i%4*5)+')"><path class="star" style="animation-delay:-'+i*.71+'s" d="M0 -8Q1 0 6 0Q0 1 0 8Q-1 0 -6 0Q0 -1 0 -8" fill="'+['#fff395','#ff599e','#00e8ff'][i%3]+'"/></g>').join('')
const neck='M585 573C518 521 535 485 508 441C489 407 456 386 466 348C475 313 521 308 546 338C568 367 542 407 566 445Q613 511 585 573Z'
const feathers=Array.from({length:9},(_,i)=>'<g transform="translate('+(493+i*6)+' '+(386+i*11)+') rotate(-32) scale(.65)"><path d="M0 0Q-15 22 0 39Q15 22 0 0" fill="url(#evplume)"/><path d="M0 9Q-7 19 0 25Q7 19 0 9" fill="#3513c5"/></g>').join('')
const scene='<svg aria-hidden="true" class="eaves-garden" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs>'+defs+'<filter id="evnoise"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in2="SourceGraphic" mode="soft-light"/></filter><radialGradient id="evsun"><stop stop-color="#ffdd46"/><stop offset=".43" stop-color="#ff5345"/><stop offset=".7" stop-color="#ff17ac"/><stop offset=".87" stop-color="#1744fc"/><stop offset="1" stop-color="#00e9ff"/></radialGradient><radialGradient id="evhead" cx=".66" cy=".33" r=".78"><stop stop-color="#070138"/><stop offset=".58" stop-color="#100db9"/><stop offset=".85" stop-color="#02b4ff"/><stop offset="1" stop-color="#f25fd2"/></radialGradient></defs>'+
'<g class="dust">'+stars+'</g>'+
'<g transform="translate(77 478) scale(.87)"><g class="sway" filter="url(#evnoise)"><g transform="rotate(-19) scale(1.1 1.8)">'+leaf+'</g><g transform="rotate(16) scale(.96 1.4)">'+leaf+'</g><g transform="rotate(65) scale(-.6 .66)">'+leaf+'</g><path d="M0 0Q-70 -100 -42 -186Q-50 -90 0 0" fill="url(#evgreen)"/><g transform="translate(-40 -177) rotate(-18) scale(.82)">'+rays+'<path fill="url(#evgreen)" d="M-44 2Q-5 -89 44 2Q0 42 -44 2"/><g class="blink"><path d="M-38 0Q0 -45 38 0Q0 33 -38 0" fill="#fff2d4"/><g class="gaze"><circle cy="-3" r="18" fill="url(#evsun)"/><circle cy="-3" r="9"/><circle cx="4" cy="-9" r="3" fill="white"/></g></g></g></g><g class="breathe" filter="url(#evnoise)">'+bloom+'<path d="M-66 -30Q-24 -40 0 6Q24 -40 66 -30Q26 41 0 22Q-26 41 -66 -30" fill="url(#evberry)"/><path d="M0 25Q-33 -3 0 -40Q33 -3 0 25" fill="url(#evpetal)"/><circle cy="-42" r="6" fill="#fff1ad"/></g></g>'+
'<g transform="translate(524 467) rotate(25) scale(.44)">'+bloom+'</g>'+
'<g transform="translate(81 -3) scale(.838)"><g class="bird" filter="url(#evnoise)"><path fill="url(#evnight)" d="'+neck+'"/>'+feathers+'<g transform="translate(509 337)"><g class="crest">'+crown+'</g></g>'+
'<path fill="url(#evhead)" d="M467 378C448 329 492 304 520 316Q555 328 555 368Q512 411 467 378"/>'+
'<path d="M484 342Q456 344 414 387Q449 381 492 371Z" fill="url(#evplume)"/><path d="M415 387Q444 369 481 368" stroke="#14022c" fill="none" stroke-width="2"/><path d="M467 348Q503 304 540 353Q510 325 467 348" fill="#12d5ff"/><g transform="translate(502 352)"><g class="blink"><circle r="19" fill="url(#evsun)"/><circle r="9"/><circle r="3" cx="-4" cy="-5" fill="#fff"/></g></g>'+
'<path d="M583 571Q556 534 566 489Q607 543 583 571" fill="url(#evplume)"/></g></g>'+
'</svg>'
if(window.top!==window.self)return
const flowers=scene.slice(scene.indexOf('<g transform="translate(77'),scene.indexOf('<g transform="translate(524'))
const bird=scene.slice(scene.indexOf('<g transform="translate(81'),scene.lastIndexOf('</svg>'))
const star='<path class="star" fill="#ffcb73" d="M0 -14Q3 0 11 0Q1 3 0 16Q-1 2 -11 0Q-1 -1 0 -14"/>'
const twine='<path d="M-25 -120Q155 15 34 168T43 475T29 782T24 1082T40 1382T30 1690T30 2030" fill="none" stroke="url(#evgreen)" stroke-width="9"/>'+Array.from({length:13},(_,i)=>'<g transform="translate('+(i%2?30:37)+' '+(i*152+20)+')"><g transform="rotate('+(i%2?48:82)+') scale(.5)">'+leaf+'</g><g transform="translate('+(i%2?94:64)+' -21) scale(.78)">'+star+'</g></g>').join('')
const mandala='<g class="spin">'+Array.from({length:16},(_,i)=>'<g transform="rotate('+22.5*i+')"><path d="M0 0Q-36 -90 0 -126Q36 -90 0 0" fill="url(#evplume)"/><path d="M0 -50Q-18 -91 0 -112Q18 -91 0 -50" fill="url(#evhead)"/></g>').join('')+'<circle r="55" fill="url(#evsun)"/><circle r="23" fill="#0a051a"/></g>'
const diya='<g class="breathe"><path fill="url(#evplume)" d="M0 20C-70 -10 8 -58 4 -106C58 -34 44 -9 0 20"/><path fill="#fff39c" d="M0 22Q-18 1 4 -35Q30 4 0 22"/></g><path fill="url(#evberry)" d="M-95 -4Q0 34 95 -4Q66 91 0 85Q-69 85 -95 -4"/><path d="M-88 10Q0 62 88 10Q0 88 -88 10" fill="#ffdb4a"/><ellipse cy="83" rx="35" ry="6" fill="#fb7860"/>'
const feather='<g class="sway"><path d="M-49 118Q-133 -63 30 -125Q154 30 -49 118" fill="url(#evleaf)"/>'+Array.from({length:15},(_,i)=>'<path d="M'+(-46+i*4)+' '+(109-i*12)+' Q-16 '+(60-i*12)+' -76 '+(36-i*10)+'" stroke="#a6f8cc" fill="none" opacity=".46"/>').join('')+'<path d="M-20 65Q-107 -12 34 -107Q128 -14 -20 65" fill="url(#evplume)"/><ellipse cy="-20" cx="7" rx="41" ry="52" fill="url(#evhead)"/><path d="M-55 145Q-38 38 -1 10" fill="none" stroke="#ffe460" stroke-width="6"/></g>'
const kite='<g class="sway"><path fill="none" stroke="url(#evberry)" stroke-width="7" d="M0 34Q58 87 10 101T24 171"/><path d="M0 -125L98 -35L0 65L-98 -35Z" fill="url(#evnight)"/><path d="M0 -125V65L98 -35Z" fill="url(#evberry)"/><path d="M-98 -35Q0 -114 98 -35Q0 -60 -98 -35" fill="#ffe155"/><path d="M-30 98L0 56L34 98Z" fill="url(#evplume)"/></g>'
const paisley='<g class="sway"><path fill="url(#evplume)" d="M0 97C-119 86 -102 -123 76 -111C-69 -71 168 86 0 97"/><path fill="url(#evhead)" d="M0 77C-94 64 -69 -62 11 -78C-46 -19 101 55 0 77"/><g transform="translate(-8 26) scale(.31)">'+mandala+'</g></g>'
const bell='<g class="sway"><path fill="url(#evberry)" d="M-86 52C-30 7 -80 -65 0 -84C80 -65 30 7 86 52Z"/><circle r="15" cy="-90" fill="#ffc558"/><ellipse cy="52" rx="85" ry="15" fill="#40002d" stroke="#ffb84b" stroke-width="7"/><circle cy="68" r="19" fill="url(#evplume)"/><path d="M-53 -27L0 13L53 -27L0 -8Z" fill="#fffda7"/></g>'
const fish='<g class="breathe"><path fill="url(#evnight)" d="M-6 -120Q-112 -36 -9 53L-56 119L0 99L62 119L8 53Q109 -28 -6 -120"/><circle cx="-14" cy="-66" r="17" fill="#fff59f"/><circle cx="-17" cy="-69" r="9"/>'+Array.from({length:5},(_,i)=>'<path transform="translate(0 '+(i*15)+')" d="M-48 -31Q0 7 47 -31Q0 23 -48 -31" fill="url(#evplume)"/>').join('')+'</g>'
const lotus='<g class="breathe">'+bloom+'<g transform="translate(0 -1) scale(.78 -1)">'+bloom+'</g><circle r="34" fill="url(#evsun)"/></g>'
const wheel='<g class="spin">'+rays+'<g transform="rotate(180)">'+rays+'</g><circle r="24" fill="url(#evsun)"/></g>'
const iris='<g class="spin">'+Array.from({length:24},(_,i)=>'<path transform="rotate('+i*15+')" d="M0 0Q-60 -72 -14 -120L-4 -115L3 -124C48 -65 -31 -60 0 0" fill="url(#evplume)"/>').join('')+'</g><g class="blink"><path d="M-39 0Q0 -48 39 0Q0 48 -39 0" fill="#fff4ff"/><circle r="19" fill="url(#evberry)"/><circle r="11" fill="#10031e"/><circle r="5" cx="6" cy="-7" fill="white"/></g>'
const halo='<g class="spin">'+[16,12,8].map((n,k)=>Array.from({length:n},(_,i)=>'<circle transform="rotate('+360*i/n+')" cy="'+(-97+32*k)+'" r="30" fill="url(#'+['evgreen','evplume','evberry'][k]+')"/>').join('')).join('')+'</g><circle r="20" fill="url(#evsun)"/>'
const motifs=[mandala,diya,feather,kite,paisley,bell,fish,lotus,'<g transform="scale(1.6)">'+wheel+'</g>','<g transform="translate(-65 -418)">'+flowers+'</g>','<g transform="translate(504 -335) scale(-1 1)">'+bird+'</g>']
motifs.push(iris,halo)
const routes=['','start','app','listen','scan','convert','translate','assistant','learn','phrasebook','signs','progress','algorithms','maps','guide','explore','rooms','friends','community','challenges','leaderboard','journal','settings','voice','privacy','about','onboarding']
const patterns=[[9,0,10],[1,7,5],[10,4,2],[5,8,1],[4,10,0],[3,2,7],[6,0,6],[10,8,5],[2,5,3],[7,4,1],[5,3,7],[1,0,1],[8,4,8],[3,10,3],[4,9,1],[6,7,2],[1,5,0],[10,7,10],[4,2,7],[8,3,5],[0,1,2],[2,4,9],[9,2,9],[5,10,5],[7,8,4],[10,9,1],[3,4,2]]
// Move the boundary in whole cells. Both layers share the same stepped edge.
const quiet=matchMedia('(prefers-reduced-motion:reduce)')
function sweep(oldRail,rail){
 if(!oldRail||quiet.matches||!rail.animate){oldRail?.remove();return}
 const w=rail.clientWidth,h=rail.clientHeight
 const cell=Math.max(4,Math.ceil(w/12)),cols=Math.ceil(w/cell)
 const fx=document.createElement('canvas')
 fx.width=w;fx.height=h;fx.style.cssText='position:absolute;inset:0;pointer-events:none'
 rail.appendChild(fx)
 const ctx=fx.getContext('2d')
 const start=performance.now(),duration=760
 const offsets=Array.from({length:cols},(_,i)=>Math.round(Math.sin(i*4.3)*2+Math.random()*2))
 const colors=['#fcfda7','#ff4395','#10dcff','#feb04e','#774fff']
 function frame(time){
   if(!rail.isConnected||rail.dataset.exit||time-start>=duration||quiet.matches){
     rail.style.clipPath='';fx.remove();oldRail.remove();return
   }
   const t=Math.max(0,(time-start)/duration)
   const front=h+cell*6-(h+cell*20)*(1-Math.pow(1-t,1.6))
   const edge=[]
   ctx.clearRect(0,0,w,h)
   for(let i=0;i<cols;i++){
     const x=i*cell,y=(Math.round(front/cell)+offsets[i])*cell
     edge.push(x+'px '+y+'px',(x+cell)+'px '+y+'px')
     for(let j=0;j<12;j++){
       const seed=(i*43+j*31+Math.floor(t*14)*13)%101
       if(seed<j*8)continue
       ctx.globalAlpha=(1-j/12)*.95
       ctx.fillStyle=colors[seed%colors.length]
       ctx.fillRect(x,y+j*cell,cell,cell)
     }
   }
   oldRail.style.clipPath='polygon(0 0,'+edge.join(',')+',100% 0)'
   rail.style.clipPath='polygon(0 100%,'+edge.join(',')+',100% 100%)'
   requestAnimationFrame(frame)
 }
 frame(start)
 rail.querySelectorAll('.jewel').forEach((box,i)=>box.animate([
   {translate:'0 32px',opacity:0},{translate:'0 -4px',opacity:1,offset:.78},{translate:'0 0',opacity:1}
 ],{delay:(2-i)*105,duration:520,easing:'ease-out',fill:'backwards'}))
}
const palette=document.createElementNS('http://www.w3.org/2000/svg','svg')
palette.setAttribute('aria-hidden','true')
palette.style.cssText='position:absolute;width:0;height:0;overflow:hidden'
palette.innerHTML=scene.slice(scene.indexOf('<defs>'),scene.indexOf('</defs>')+7)
document.body.appendChild(palette)
let active=''
function display(){
const path=location.pathname.replace(/^\/eaves\/?/,'').replace(/\/$/,'').split('/').pop()
const stage=path==='onboarding'?Math.max(0,Math.min(14,Number(new URLSearchParams(location.search).get('step'))||0)):0
const language=document.documentElement.dataset.learning||''
const seed=Array.from(language).reduce((h,c)=>(h*31+c.charCodeAt(0))%65521,0)
const slug=path+'-'+stage+'-'+language
if(active===slug)return
active=slug
const n=Math.max(0,routes.indexOf(path))
const original=path==='audiobook'?[12,11,12]:path==='learn'?[2,11,3]:path==='convert'?[11,12,7]:patterns[n],color=(language?seed+n*4+stage*12:n*23+stage*33)%360
const order=language ? [13,original[(n+seed)%3],14] : original
const petals=5+seed%9
const fan=Array.from({length:petals},(_,i)=>'<g transform="rotate('+360*i/petals+')"><path d="M0 0Q-62 -90 0 -123Q52 -83 0 0" fill="url(#evberry)" stroke="url(#evplume)" stroke-width="3"/><path d="M0 -14Q-23 -75 0 -105Q26 -72 0 -14" fill="url(#evplume)"/><circle cy="-91" r="4" fill="#fffad2"/></g>').join('')
motifs[13]='<g class="spin">'+fan+'</g><g class="breathe"><circle r="36" fill="url(#evsun)"/><circle r="20" fill="url(#evnight)"/></g>'
const emblem={zh:'灯',ja:'桜',es:'ñ',ko:'한',fr:'œ',en:'Aa',ar:'ع',de:'ß',ru:'Я',pt:'ã',ta:'அ',bn:'অ',hi:'अ',te:'అ',gu:'અ',kn:'ಅ',ml:'അ',mr:'म',pa:'ਅ',ur:'ا',as:'অ',od:'ଅ',th:'ก',yue:'粵',el:'Ω',he:'א',vi:'ươ',tr:'Ğ'}[language.split('-')[0]] || language.split('-')[0].toUpperCase().replace(/[^A-Z]/g,'').slice(0,3)
motifs[14]='<g class="breathe"><circle r="111" fill="url(#evplume)"/><circle r="96" fill="url(#evnight)"/><circle r="77" fill="#120e22" stroke="#fff2bd" stroke-width="3"/><text x="0" y="4" fill="#fff6ce" font-family="Urbanist_500Medium" font-size="'+(emblem.length>1?58:90)+'" text-anchor="middle" dominant-baseline="central">'+emblem+'</text></g>'
const previous=[...document.querySelectorAll('.edge:not([data-exit])')]
previous.forEach(el=>{el.dataset.exit='1';el.style.pointerEvents='none'})
for(const right of [false,true]){
 const rail=document.createElement('div')
 rail.dataset.theme=slug;rail.className='edge '+(right?'east':'west')
 rail.setAttribute('aria-hidden','true')
 rail.style.setProperty('--hue',color+'deg')
 const vine=(n+seed)%3===0?twine:(n+seed)%3===1?'<path d="M100 0V1640" stroke="url(#evgreen)" stroke-width="4"/>'+Array.from({length:29},(_,i)=>'<g transform="translate(100 '+(25+i*57)+')"><circle r="'+(i%2?6:13)+'" fill="url(#evberry)"/>'+ (i%3===0?'<g transform="translate(42 0)">'+star+'</g>':'')+'</g>').join(''):'<path fill="none" stroke="url(#evleaf)" stroke-width="6" d="M100 -20'+('q142 88 0 164t0 164').repeat(6)+'"/><g transform="translate(202 0) scale(-1 1)">'+twine+'</g>'
 rail.innerHTML='<svg class="eaves-garden vine" viewBox="0 0 202 1640" preserveAspectRatio="none">'+'<g '+(right?'transform="translate(201 0) scale(-1 1)"':'')+'>'+vine+'</g></svg>'
 ;(right?order.slice().reverse():order).forEach((k,i)=>{
 const j=stage&&!language?(k+stage)%motifs.length:k
 const box=document.createElement('div')
 box.className='jewel'
 box.style.top=[21,51,81][i]+'%'
 box.style.setProperty('--delay',(-i*1.8-n*.1)+'s')
 const view=j===10?'-131 -164 262 330':j===9?'-116 -175 232 280':'-138 -138 276 276'
 box.innerHTML='<svg class="eaves-garden" viewBox="'+view+'"><g '+(right&&j!==14?'transform="scale(-1 1)"':'')+'>'+motifs[j]+'</g></svg>'
 rail.appendChild(box)
 })
 document.body.appendChild(rail)
 sweep(previous[Number(right)],rail)
}}
display()
new MutationObserver(display).observe(document.getElementById('root'),{childList:true,subtree:true})
addEventListener('popstate',display)
document.addEventListener('eaves-language',display)

function touch(e){
 if(quiet.matches)return
 const rail=e.target.closest?.('.edge')
 if(!rail)return
 if(rail.dataset.exit)return
 const box=[...rail.querySelectorAll('.jewel')].sort((a,b)=>Math.abs(a.getBoundingClientRect().top+a.offsetHeight/2-e.clientY)-Math.abs(b.getBoundingClientRect().top+b.offsetHeight/2-e.clientY))[0]
 if(e.type==='pointermove'){
   rail.querySelectorAll('.jewel').forEach(x=>x.classList.toggle('glow',x===box))
   return
 }
 box.querySelector('svg').animate([{transform:'rotate(0deg) scale(.78)'},{transform:'rotate(16deg) scale(1.25)',filter:'hue-rotate(110deg)'},{transform:'rotate(0deg) scale(1)'}],{duration:850,easing:'ease-out'})
}
addEventListener('pointermove',touch,{passive:true})
addEventListener('pointerdown',touch,{passive:true})
})()
