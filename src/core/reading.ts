export type Pair = {index:number;spoken:string;subtitle:string}
export type Passage = Pair & {source:string;page:number}
export const maxUpload=25*1024*1024

export function alignedPairs(value:unknown,count:number):Pair[]{
  const valid=(s:unknown)=>typeof s==='string' && s.trim() && s.length<=1000
  if(!Array.isArray(value)||value.length!==count||!value.every((line,i)=>line?.index===i && valid(line.spoken) && valid(line.subtitle)))
    throw Error('The translation lost a line. Please try again.')
  return value.map(({index,spoken,subtitle})=>({index,spoken,subtitle}))
}

export function passages(pages:string[]){
  const result:{source:string;page:number}[]=[]
  pages.forEach((text,page)=>{
    for(const line of text.split(/\r?\n|(?<=[.!?।])\s+|(?<=[。！？])/u)){
      let start=0
      while(start<line.length){
        let end=Math.min(line.length,start+440)
        if(end<line.length){
          const space=line.lastIndexOf(' ',end)
          if(space>start+180)end=space
          if(/[\uD800-\uDBFF]/.test(line[end-1]!))end--
        }
        const source=line.slice(start,end).trim()
        if(source)result.push({source,page:page+1})
        start=end
      }
    }
  })
  return result
}
