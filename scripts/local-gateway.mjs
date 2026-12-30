/** XAMPP development only. Node 24 runs the same request handler as Vercel. */
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import './ts-hooks.mjs'
const {handle}=await import('../worker/gateway.ts')
const {clip}=await import('../worker/clip.ts')
const {reserve}=await import('../worker/policy.ts')
mkdirSync('.expo',{recursive:true})
const port=Number(process.env.EXPO_PUBLIC_LOCAL_PORT)||48163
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
  if(req.headers.host!=='127.0.0.1:'+port||req.headers.origin!=='http://localhost'||!/^\/api\/[a-z-]+(\?[\w=&-]*)?$/.test(req.url))return fail(403)
  try{
    if(!['POST','OPTIONS','GET'].includes(req.method)||(req.method==='GET')!==req.url.startsWith('/api/clip?')&&req.method!=='OPTIONS')return fail(405)
    if(req.method==='POST' && !(Number(req.headers['content-length'])<=4300000))return fail(413)
    const parts=[]
    for await(const chunk of req)parts.push(chunk)
    const headers=new Headers(req.headers)
    headers.delete('x-real-ip')
    const request=new Request('http://127.0.0.1:'+port+'/api/gateway?path='+req.url.slice(5).replace('?','&'),{
      method:req.method,headers,body:req.method==='POST'?Buffer.concat(parts):undefined
    })
    const reply=await (req.method==='GET'?clip:handle)(request,take)
    res.writeHead(reply.status,Object.fromEntries(reply.headers))
    res.end(Buffer.from(await reply.arrayBuffer()))
  }catch{fail(500)}
}).listen(port,'127.0.0.1',()=>console.log('Local Eaves API ready'))
