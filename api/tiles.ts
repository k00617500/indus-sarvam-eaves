/** Only a single CARTO tile from either approved style. Never expose the server credential. */
export async function GET(request:Request) {
  const url=new URL(request.url), q=url.searchParams
  const origin=request.headers.get('origin') || ''
  if(origin && origin!==url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return new Response(null,{status:403})
  const key=process.env.CARTO_KEY || process.env.EXPO_PUBLIC_CARTO_KEY
  const style=q.get('style')
  const value=(name:string)=>/^\d{1,6}$/.test(q.get(name)??'') ? Number(q.get(name)) : -1
  const x=value('x'),y=value('y'),z=value('z')
  // Unknown extras would each count as a new tile and go past the cache.
  if([...q.keys()].some(k=>!['style','x','y','z'].includes(k))) return new Response(null,{status:400})
  if((style!=='light' && style!=='dark') || z<0 || z>19 || x<0 || y<0 || x>=2**z || y>=2**z) return new Response(null,{status:400})
  if(!key)return new Response(null,{status:503})
  try {
    const tile=await fetch('https://a.basemaps.cartocdn.com/'+style+'_all/'+z+'/'+x+'/'+y+'@2x.png?key='+encodeURIComponent(key),{redirect:'error',signal:AbortSignal.timeout(10000)})
    if(tile.ok && tile.headers.get('content-type')?.startsWith('image/png')) {
      const bytes=await tile.arrayBuffer()
      if(new DataView(bytes).getUint32(16)===512) return new Response(bytes,{headers:{
        'Content-Type':'image/png','Access-Control-Allow-Origin':origin||url.origin,'Vary':'Origin',
        'Cache-Control':'public, max-age=3600, s-maxage=86400'
      }})
    }
  } catch { /* No upstream details in error responses. */ }
  return new Response(null,{status:502})
}
