import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {build} from '../src/api.js'
import {session,origin} from '../src/auth.js'
import {drain,configuration,deliver} from '../src/push.js'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('src/policy.wasm'))).exports
export function fixture(){
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('migrations/0001_community.sql','utf8'))
 const DB={
 prepare(s){return {bind(...a){
 const q=db.prepare(s)
 return {run:()=>({meta:q.run(...a)}),first:()=>q.get(...a),all:()=>({results:q.all(...a)})}
 }}},
 async batch(list){db.exec('BEGIN');try{const v=list.map(s=>s.run());db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}}
 }
 const env={DB,PUSH_TELEGRAM:JSON.stringify({enabled:true,token:'0:dummy',chat:'test'})}
 const app=build(wasm,async(req,db)=>{
 const user=req.headers.get('test-user')
 if(user)return {actor:user,admin:user==='staff'}
 return session(req,db)
 })
 const send=async(path,user,data,expect=200,token)=>{
 const r=await app.request(path,{method:data?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',...(user?{'test-user':user}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined},env)
 const v=await r.json()
 assert.equal(r.status,expect,JSON.stringify([path,r.status,v.message]))
 return v
 }
 return {db,env,app,send}
}
test('OpenAPI',async()=>{
 const doc=await fixture().send('/openapi.json')
 assert.equal(doc.openapi,'3.1.0')
 assert.ok(doc.paths['/posts/{id}/replies'])
})
test('announcement, nested replies, notification scope, idempotence, role checks and dispatch',async()=>{
 const {send,db,env}=fixture()
 const d={title:'发布测试',project:'闲置集市',kind:'公告',body:'内容',requestId:crypto.randomUUID(),channels:['telegram']}
 await send('/posts',null,d,401)
 await send('/posts','u',d,403)
 await send('/posts','staff',{...d,title:'x\u0000y'},400)
 await send('/follow','u',{project:d.project,active:true})
 const {id}=await send('/posts','staff',d)
 assert.equal((await send('/posts','staff',d)).id,id)
 assert.equal((await send('/me','u')).unread,1)
 const notes=await send('/notifications','u')
 assert.equal(notes.length,1)
 await send('/notifications/read','u',{through:notes[0].seq})
 assert.equal((await send('/me','u')).unread,0)
 const feed=await send('/posts?limit=1')
 assert.equal(feed.items[0].title,d.title)
 const path='/posts/'+id
 const r=await send(path+'/replies','u',{body:'测试',requestId:crypto.randomUUID()})
 await send(path+'/replies','staff',{body:'已收到',parent:r.id,requestId:crypto.randomUUID()})
 await send(path+'/reaction','u',{active:true,action:'like'})
 assert.equal((await send(path,'u')).post.likes,1)
 assert.equal((await send('/me','u')).unread,1)
 await send(path+'/moderate','u',{action:'lock'},403)
 await send(path+'/moderate','staff',{action:'lock'})
 await send(path+'/replies','u',{body:'测试',requestId:crypto.randomUUID()},409)
 await send(path+'/report','u',{reason:'请核实'})
 assert.equal((await send('/admin','staff')).reports.length,1)
 let attempts=0
 const mock=async()=>{attempts++;return Response.json({ok:true,result:{message_id:1}})}
 await Promise.all([drain(env,mock),drain(env,mock)])
 assert.equal(attempts,1)
 assert.equal(db.prepare('select state from outbox').get().state,'sent')
 await send(path+'/sync','staff',{channel:'telegram',confirm:true},409)
 const {token}=await send('/tokens','staff',{})
 const me=await send('/me',null,null,200,token)
 assert.equal(me.admin,false)
 await send('/posts',null,d,403,token)
 await send('/tokens/revoke','staff',{})
 await send('/posts',null,d,401,token)
 await send(path+'/moderate','staff',{action:'hide'})
 await send(path,null,null,404)
})
test('four adapters use mock transport only',async()=>{
 for(const [channel,cfg,response] of [
 ['telegram',{token:'0:test',chat:1},{ok:true,result:{message_id:1}}],
 ['discord',{webhook:'https://discord.com/api/webhooks/0/test'},{id:1}],
 ['qq',{endpoint:'https://example.org',token:'dummy',group:1},{status:'ok',retcode:0}],
 ['github',{token:'dummy',repositoryId:'repo',categoryId:'cat'},{data:{createDiscussion:{discussion:{id:'ok'}}}}]]){
 const config=configuration({['PUSH_'+channel.toUpperCase()]:JSON.stringify({enabled:true,...cfg})},channel)
 assert.ok(config)
 const data={title:'test',body:'正文',project:'Lilyco',id:crypto.randomUUID()}
 assert.equal(await deliver(channel,config,data,async(url,init)=>{assert.ok(init.body.includes(data.id));return Response.json(response)}),'sent')
 assert.equal(await deliver(channel,config,data,async()=>new Response(null,{status:429})),'retry')
 }
})
