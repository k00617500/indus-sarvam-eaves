import { it, expect } from 'vitest'
import { apply, view, EMPTY_FEED, type Feed, type Action } from '../worker/social'

const now=Date.UTC(2026,11,26)
const send=(f:Feed,handle:string,type:Action['type'],to?:string,extra:Partial<Action>={}) =>
  apply(f,{type,handle,to,...extra},'secret-'+handle,handle,now) as Feed
const base=send(send(EMPTY_FEED,'sam','register'),'kim','register')
it('requires consent and does not reveal messages or private identifiers to others',()=>{
  const invite=send(base,'sam','invite','kim')
  expect(send(invite,'sam','accept','kim')).toBe('friends')
  expect(send(invite,'sam','message','kim',{text:'Hi'})).toBe('friends')
  const friends=send(invite,'kim','accept','sam')
  const chat=send(friends,'sam','message','kim',{text:'Practise later?'})
  expect(JSON.stringify(view(chat,'stranger',now))).not.toContain('Practise later?')
  const mine=view(chat,'secret-kim',now)
  expect(JSON.stringify(mine)).not.toContain('secret-')
  expect(mine.contacts[0]!.messages[0]?.text).toBe('Practise later?')
  const id=mine.contacts[0]!.messages[0]!.id
  expect(view(chat,'secret-kim',now+31*86400000).contacts[0]!.messages).toEqual([])
  const flagged=send(chat,'kim','flag-message','sam',{id})
  expect(flagged.flags).toHaveLength(1)
  expect(flagged.messages).toHaveLength(0)
  expect(send(flagged,'sam','invite','kim')).toBe('nobody')
  const left=send(flagged,'kim','leave')
  expect(left.names).toEqual({sam:'secret-sam'})
  expect(left.flags).toHaveLength(0)
})
it('filters contact details and abuse in posts and messages',()=>{
  for(const text of ['send n.u.d.e.s','1d10t','www.example.com','123 456 7890']){
    expect(send(base,'kim','post',undefined,{text})).toBe('unsafe')
    expect(send(base,'kim','message','sam',{text})).toBe('unsafe')
  }
})
it('accepts one score per day and resets the leaderboard on Monday UTC',()=>{
  const data={score:4,id:String(now/86400000)}
  const f=send(base,'kim','daily',undefined,data)
  expect(send(f,'kim','daily',undefined,data)).toBe('duplicate')
  expect(send(f,'sam','daily',undefined,{...data,score:6})).toBe('score')
  expect(view(f,'',now).cup[0]?.score).toBe(4)
  expect(view(f,'',now+2*86400000).cup).toHaveLength(0)
})
