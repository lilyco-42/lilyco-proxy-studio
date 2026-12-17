export const origin='https://lilyco42.top'
export async function hash(value){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function session(req,db,checkAdmin){
 const token=req.headers.get('Authorization')
 if(token){
 if(!/^Bearer lc_[a-f0-9]{64}$/.test(token))return null
 const row=await db.prepare('SELECT actor FROM tokens WHERE digest=? AND expires>?').bind(await hash(token.slice(7)),Date.now()).first()
 return row?{actor:row.actor,admin:false,client:true}:null
 }
 const values=(req.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith('__Host-lilyco_account='))
 if(values.length!==1||!/^__Host-lilyco_account=[\w-]{43}$/.test(values[0]))return null
 const headers={Cookie:values[0],Origin:origin,'Accept':'application/json','Cache-Control':'no-store'}
 const get=(path,extra={})=>fetch(origin+path,{headers:{...headers,...extra},redirect:'manual',signal:AbortSignal.timeout(7000),cf:{cacheTtl:0,cacheEverything:false}})
 const result=await get('/api/v1/account/session')
 if(result.status===401)return null
 if(!result.ok)throw Error('identity')
 const {id}=await result.json()
 if(typeof id!=='string'||!id)throw Error('identity')
 let admin=false
 if(checkAdmin){
 const r=await get('/api/v1/admin/accounts/roles',{'X-Lilyco-Admin':'session','Sec-Fetch-Site':'same-origin'})
 if(r.ok){
 const body=await r.json()
 admin=body.ok===true&&typeof body.data?.owner==='boolean'&&!!body.data?.roles
 }
 }
 return {actor:(await hash('lilyco-community-v1:'+id)).slice(0,24),admin,client:false}
}
