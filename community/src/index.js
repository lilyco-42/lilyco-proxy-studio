import module from './policy.wasm'
import {build} from './api.js'
import {drain} from './push.js'
const {exports:wasm}=new WebAssembly.Instance(module)
const api=build(wasm)
const base='/community/api/v1'
export default {
 async fetch(req,env,ctx){
  const url=new URL(req.url)
  if(url.pathname==='/community')return Response.redirect(url.origin+'/community/'+url.search,308)
  if(url.pathname.startsWith(base+'/')){
   url.pathname=url.pathname.slice(base.length)
   if(req.method==='POST'&&(!req.headers.has('Content-Length')||Number(req.headers.get('Content-Length'))>65536))return Response.json({message:'需要有效的请求长度，最多 64 KB'},{status:413})
   return api.fetch(new Request(url,req),env,ctx)
  }
  if(!url.pathname.startsWith('/community/')||!['GET','HEAD'].includes(req.method))return new Response(null,{status:404})
  url.pathname=url.pathname.slice('/community'.length)
  const file=await env.ASSETS.fetch(new Request(url,{method:req.method}))
  const res=new Response(file.body,file)
  res.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'none'")
  res.headers.set('Cache-Control',url.pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache, no-transform')
  res.headers.set('Referrer-Policy','no-referrer')
  res.headers.set('X-Content-Type-Options','nosniff')
  return res
 },
 async scheduled(event,env){await drain(env)}
}
