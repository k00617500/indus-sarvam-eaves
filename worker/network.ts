import type { Action, Feed } from './social'

interface Pair { from: string; to: string }
interface Message extends Pair { id: string; at: number; text: string }
interface Entry { owner: string; day: number; score: number; at: number }
export interface Network {
  links?: (Pair & { accepted: boolean })[]
  blocked?: Pair[]
  messages?: Message[]
  flags?: Message[]
  cup?: Entry[]
}
const DAY = 86400000
const between = (x: Pair, a: string, b: string) => (x.from === a && x.to === b) || (x.from === b && x.to === a)
export const blocked = (f: Network,a: string,b: string) => !!f.blocked?.some(x=>between(x,a,b))
export function allowed(input: unknown): boolean {
  if (input === undefined) return true
  if (typeof input !== 'string') return false
  const s = input.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}\p{Cc}]/gu,'')
  if (/https?:|www\.|[\w-]+\.(?:com|me|net|org|io|ph|in|gg)\b|\S@\S|(?:\d[\s().+-]*){7}|[🍆🍑🔞]/u.test(s)) return false
  const plain = s.replace(/0/g,'o').replace(/[1!]/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/[$5]/g,'s').replace(/7/g,'t')
  const flat = plain.replace(/[^\p{L}]/gu,'').replace(/(.)\1{2,}/gu,'$1')
  return !/fuck|bitch|asshole|dumbass|shithead|idiot|stupid|loser|kill(?:you|urself|yourself)|g[o]+die|hateyou|porn|sex|nudes?|naked|penis|vagina|blowjob|dickpic|horny|slut|whore|rapeyou|nigg[ae]|faggot|putangina|tangina|gagoka|bobo|ulol|pakyou|chutiya|madarchod|bhenchod|puta(?:ng|ka)|चतय|मदरचद/u.test(flat)
    && !/\b(shit|kys|dick|cunt|pussy|gago|tanga|puta|pakyu|tite|puke|boobs|kinky|stfu|jerk|ugly|retard|sext)\b/.test(plain)
}

export function forget(f: Network,o: string): Network {
  const keep = (p:Pair)=>p.to!==o && p.from!==o
  return {links:f.links?.filter(keep),blocked:f.blocked?.filter(keep),messages:f.messages?.filter(keep),flags:f.flags?.filter(keep),cup:f.cup?.filter(x=>x.owner!==o)}
}
export function connect(f: Feed,a: Action,from: string,now:number,id:string): Feed|string|undefined {
  const day = Math.floor(now/DAY)
  f.messages = (f.messages??[]).filter(m=>now-m.at<30*DAY)
  f.flags = (f.flags??[]).filter(m=>now-m.at<30*DAY)
  f.cup = (f.cup??[]).filter(x=>day-x.day<7)
  if (a.type==='register') return f
  if (a.type==='daily') {
    if (!Number.isInteger(a.score) || a.score!<0 || a.score!>5 || a.id!==String(day)) return 'score'
    if (f.cup.some(x=>x.owner===from && x.day===day)) return 'duplicate'
    f.cup.push({owner:from,day,at:now,score:a.score!})
    return f
  }
  if (!['invite','accept','disconnect','block','unblock','message','flag-message'].includes(a.type)) return
  const to = typeof a.to==='string' ? f.names[a.to.trim().normalize('NFKC').toLowerCase().replace(/^@/,'')] : ''
  if (typeof to!=='string' || !to || to===from) return 'nobody'
  const links=f.links??[], blocks=f.blocked??[], link=links.find(x=>between(x,from,to))
  if (a.type==='unblock') { f.blocked=blocks.filter(x=>x.from!==from || x.to!==to); return f }
  if (a.type==='flag-message') {
    const message=f.messages.find(m=>m.id===a.id && m.from===to && m.to===from)
    if (!message) return 'gone'
    f.flags=[...f.flags,message].slice(-300)
  }
  if (['block','flag-message','disconnect'].includes(a.type)) {
    if (a.type==='disconnect' && !link) return 'gone'
    if (a.type==='block' && blocks.some(x=>x.from===from && x.to===to)) return 'duplicate'
    if (a.type!=='disconnect' && !blocks.some(x=>x.from===from && x.to===to)) f.blocked=[...blocks,{from,to}]
    f.links=links.filter(x=>!between(x,from,to))
    f.messages=f.messages.filter(x=>!between(x,from,to))
    return f
  }
  if (blocked(f,from,to)) return 'nobody'
  if (a.type==='invite') {
    if (link) return 'duplicate'
    if ([to,from].some(o=>links.filter(x=>x.from===o||x.to===o).length>=60)) return 'full'
    f.links=[...links,{from,to,accepted:false}]
    return f
  }
  if (a.type==='accept' && link?.to===from && !link.accepted) {
    f.links=links.map(x=>x===link?{...x,accepted:true}:x)
    return f
  }
  if (a.type!=='message'||!link?.accepted) return 'friends'
  const text=a.text?.trim()
  if (!text || text.length>300) return 'empty'
  const other=f.messages.filter(m=>!between(m,from,to))
  const thread=f.messages.filter(m=>between(m,from,to)).slice(-49)
  if (other.length+thread.length>=3000) return 'full'
  f.messages=[...other,...thread,{from,to,text,at:now,id}]
  return f
}
export function inbox(f: Feed,o:string,now:number) {
  const names=new Map(Object.entries(f.names).map(([n,k])=>[k,n]))
  const face=(k:string)=>f.faces?.[k]??''
  const day=Math.floor(now/DAY), monday=day-(day+3)%7
  const scores=new Map<string,number>()
  for (const e of f.cup??[]) if (e.day>=monday && e.day<=day && !blocked(f,o,e.owner)) scores.set(e.owner,(scores.get(e.owner)??0)+e.score)
  const cup=[...scores].sort((a,b)=>b[1]-a[1]).slice(0,50).map(([k,score])=>({by:names.get(k)!,face:face(k),mine:k===o,score}))
  const contacts=(f.links??[]).filter(x=>o && (x.to===o||x.from===o)).map(x=>{
    const k=x.to===o?x.from:x.to
    const messages=x.accepted?(f.messages??[]).filter(m=>between(m,o,k) && now-m.at<30*DAY).map(m=>({id:m.id,mine:m.from===o,at:m.at,text:m.text})):[]
    return {by:names.get(k)!,face:face(k),accepted:x.accepted,incoming:x.to===o,messages}
  })
  return {contacts,blocked:(f.blocked??[]).filter(x=>o && x.from===o).map(x=>names.get(x.to)!),cup,entered:f.cup?.some(x=>x.day===day&&x.owner===o)??false}
}
