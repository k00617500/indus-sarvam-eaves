import { DurableObject } from 'cloudflare:workers'
import { reserve, requestFor } from './policy'
import { nameOf } from '../src/core/languages'

// One globally addressed SQLite object. No await between reading and reserving a slot.
export class Budget extends DurableObject {
  take(visitor) {
    const db = this.ctx.storage.kv
    const result = reserve(db.get('usage'), Date.now(), visitor)
    if (typeof result === 'string') return result
    db.put('usage',result)
    return 'ok'
  }
}

async function speech(request) {
  const data = await request.formData()
  const file = data.get('file'), mode = data.get('mode'), lang = data.get('language_code')
  if (!(file instanceof File) || !file.size || file.size > 1100000 || !/^audio\/(wav|webm|mp4)$/.test(file.type)) return
  if (!['translate','transcribe'].includes(mode) || !(lang === 'unknown' || nameOf(lang))) return
  const body = new FormData()
  body.set('file',file,'clip.'+file.type.split('/')[1])
  body.set('mode',mode)
  body.set('model','saaras:v4')
  body.set('language_code',lang)
  return { path:'/speech-to-text', body }
}

export default {
  async fetch(request,env) {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin')
    const path = url.pathname.slice('/api'.length)
    if (origin && ![url.origin,'http://localhost','http://127.0.0.1','http://localhost:8081','http://127.0.0.1:8081'].includes(origin)) return new Response(null,{ status:403 })
    const headers = { 'cache-control':'no-store', 'access-control-allow-origin': origin || url.origin, 'vary':'Origin',
      'access-control-allow-methods':'POST, OPTIONS', 'access-control-allow-headers':'content-type,x-eaves', 'content-type':'application/json' }
    const fail = (status,reason) => Response.json({ reason },{ status,headers })
    if (request.method === 'OPTIONS') return new Response(null,{ status:204,headers })
    if (request.method !== 'POST' || request.headers.get('x-eaves') !== '1') return fail(405,'method')
    if (!env.SARVAM_KEY) return fail(503,'configuration')
    const audio = path === '/speech-to-text'
    const length = Number(request.headers.get('content-length'))
    if (!(length > 0 && length <= (audio ? 1110000 : path === '/scan' ? 1910000 : 16000))) return fail(413,'size')
    let task
    try {
      if (audio) task = await speech(request)
      else {
        const data = await request.json()
        if (['input','from','to'].some(k => k in data && typeof data[k] !== 'string')) return fail(400,'input')
        task = requestFor(path,data)
      }
    } catch { return fail(400,'input') }
    if (!task) return fail(400,'input')
    const ip = request.headers.get('CF-Connecting-IP') || 'local'
    const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.SARVAM_KEY + ':' + ip))
    const visitor = Array.from(new Uint8Array(digest).slice(0,16)).join('.')
    const quota = await env.BUDGET.getByName('shared').take(visitor)
    if (quota !== 'ok') return fail(429,quota)
    try {
      const upstream = await fetch('https://api.sarvam.ai'+task.path,{
        method:'POST', redirect:'manual', headers:{ 'api-subscription-key':env.SARVAM_KEY, ...(audio ? {} : {'content-type':'application/json'}) },
        body:audio ? task.body : JSON.stringify(task.body)
      })
      if (!upstream.ok) return fail(upstream.status >= 400 ? upstream.status : 502,'provider')
      if (task.path === '/v2/chat/completions') {
        const json = await upstream.json()
        return Response.json(JSON.parse(json.choices[0].message.content.replace(/^\s*```(?:json)?|```\s*$/gi,'')),{headers})
      }
      return new Response(upstream.body,{headers})
    } catch { return fail(502,'provider') }
  }
}
