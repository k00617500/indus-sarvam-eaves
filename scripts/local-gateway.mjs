/** XAMPP development only. Node 24 runs the same request handler as Vercel. */
import { createServer } from 'node:http'
import { registerHooks } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
registerHooks({
  resolve(specifier,ctx,next) {
    if (specifier.startsWith('.') && !/\.(ts|json)$/.test(specifier) && ctx.parentURL?.endsWith('.ts'))
      return next(specifier+'.ts',ctx)
    return next(specifier,ctx)
  }
})
const {handle}=await import('../worker/gateway.ts')
const {reserve}=await import('../worker/policy.ts')
mkdirSync('.expo',{recursive:true})
const counter='.expo/local-quota.json'
async function take(visitor,units=1){
  const old=existsSync(counter)?JSON.parse(readFileSync(counter,'utf8')):null
  const state=reserve(old,Date.now(),visitor,units)
  if(typeof state==='string')return state
  writeFileSync(counter,JSON.stringify(state))
  return 'ok'
}
createServer(async (req,res)=>{
  const fail=status=>{res.writeHead(status);res.end()}
  if(req.headers.host!=='127.0.0.1:48163'||req.headers.origin!=='http://localhost'||!/^\/api\/[a-z-]+$/.test(req.url))return fail(403)
  try{
    if(req.method!=='POST' && req.method!=='OPTIONS')return fail(405)
    if(req.method==='POST' && !(Number(req.headers['content-length'])<=4300000))return fail(413)
    const parts=[]
    for await(const chunk of req)parts.push(chunk)
    const headers=new Headers(req.headers)
    headers.delete('x-real-ip')
    const request=new Request('http://127.0.0.1:48163/api/gateway?path='+req.url.slice(5),{
      method:req.method,headers,body:req.method==='POST'?Buffer.concat(parts):undefined
    })
    const reply=await handle(request,take)
    res.writeHead(reply.status,Object.fromEntries(reply.headers))
    res.end(Buffer.from(await reply.arrayBuffer()))
  }catch{fail(500)}
}).listen(48163,'127.0.0.1',()=>console.log('Local Eaves API ready'))
