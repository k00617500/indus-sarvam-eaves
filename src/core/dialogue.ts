/** Keep speech instructions separate from the visible transcript. */
export function parseDialogue(raw:unknown,home:string,target:string){
  if(!Array.isArray(raw)||raw.length<10||raw.length>24)throw Error('episode format')
  const languages:string[]=[]
  const turns=raw.map((value,i)=>{
    const match=typeof value==='string' && /^([HT]):\s*(.+)$/su.exec(value.trim())
    if(!match || match[1] !== (i%2?"T":"H") || !match[2]?.trim() || match[2].length>1000)throw Error('episode line')
    const lang=match[1]==='T'?target:home
    if(lang==='zh'&&!/\p{Script=Han}/u.test(match[2]))throw Error('expected Mandarin script')
    languages.push(lang)
    return match[2].trim()
  })
  if(!languages.includes(home)||languages.filter(l=>l===target).length<4)throw Error('missing language')
  return {turns,languages}
}
