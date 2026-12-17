import {OpenAPIHono,createRoute,z} from '@hono/zod-openapi'
import {HTTPException} from 'hono/http-exception'
import {session,origin,hash} from './auth.js'
import {channels,configuration} from './push.js'
export const projects=['Lilyco','闲置集市','校园跑','Lilyco VPN','Lyco Music','墨页漫画','抠图作品库']
const kinds=['公告','版本更新','讨论','建议','问题反馈','教程']
const project=z.enum(projects),kind=z.enum(kinds),str=z.string(),integer=z.number().int(),bool=z.boolean(),id=str.uuid(),param=z.object({id})
const content=z.object({id,project,kind,title:str,body:str,url:str,author:str,created:integer,official:integer,pinned:integer,locked:integer,status:str,likes:integer,replies:integer,liked:integer,saved:integer}).openapi('Post')
const reply=z.object({id,post:id,parent:id.nullable(),author:str,official:integer,body:str,created:integer}).openapi('Reply')
const ack=z.object({ok:bool}),receipt=z.object({id}),channel=z.enum(channels)
const body=schema=>({required:true,content:{'application/json':{schema}}})
const answer=(schema,description='成功')=>({...body(schema),description,required:undefined})
const errors={default:answer(z.object({message:str}),'请求错误、未登录、权限不足或服务繁忙')}
const fail=(code,message)=>{throw new HTTPException(code,{message})}
const uuid=()=>crypto.randomUUID()
const publicFields=`p.id,p.project,p.kind,p.title,p.body,p.url,p.author,p.official,p.created,p.pinned,p.locked,p.status,
(SELECT count(*) FROM reactions WHERE post=p.id AND action='like') likes,
(SELECT count(*) FROM replies WHERE post=p.id AND hidden=0) replies,
EXISTS(SELECT 1 FROM reactions WHERE post=p.id AND actor=? AND action='like') liked,
EXISTS(SELECT 1 FROM reactions WHERE post=p.id AND actor=? AND action='save') saved`
const replyFields='id,post,parent,author,official,body,created'
function sql(c,s,...a){return c.env.DB.prepare(s).bind(...a)}
async function all(c,s,...a){return (await sql(c,s,...a).all()).results}
const one=(c,s,...a)=>sql(c,s,...a).first()
const actor=c=>c.get('user')?.actor||''
const admin=c=>!!c.get('user')?.admin
function text(input,n,wasm){
 const value=input.trim().normalize('NFC')
 const b=new TextEncoder().encode(value)
 if(b.length>16384)fail(400,'内容过长')
 new Uint8Array(wasm.memory.buffer,wasm.buffer(),b.length).set(b)
 if(!wasm.validate(n,b.length))fail(400,'内容为空、过长或含有无效控制字符')
 return value
}
export function build(wasm,authenticate=session){
 const app=new OpenAPIHono({defaultHook:(result,c)=>{if(!result.success)return c.json({message:'参数格式有误，请检查输入'},400)}})
 app.openAPIRegistry.registerComponent('securitySchemes','clientToken',{type:'http',scheme:'bearer'})
 app.openAPIRegistry.registerComponent('securitySchemes','lilycoSession',{type:'apiKey',in:'cookie',name:'__Host-lilyco_account'})
 app.onError((e,c)=>c.json({message:e instanceof HTTPException?e.message:'服务暂时不可用，请稍后重试'},e instanceof HTTPException?e.status:503))
 app.notFound(c=>c.json({message:'未找到接口'},404))
 app.use('*',async(c,next)=>{
 c.header('Cache-Control','private, no-store')
 c.header('X-Content-Type-Options','nosniff')
 const req=c.req.raw
 if(req.method!=='GET'){
 if(req.method!=='POST'||(!req.headers.has('authorization')&&req.headers.get('origin')!==origin)||!req.headers.get('content-type')?.startsWith('application/json'))fail(403,'请从社区页面操作')
 if(Number(req.headers.get('content-length')||0)>65536)fail(413,'内容过长')
 }
 await next()
 })
 function route(method,path,operationId,summary,access,request,schema,handle){
 const spec=createRoute({method,path,operationId,summary,request,security:access==='public'?[]:access==='member'?[{clientToken:[]},{lilycoSession:[]}]:[{lilycoSession:[]}],responses:{200:answer(schema),...errors}})
 app.openapi(spec,async c=>{
 const user=await authenticate(c.req.raw,c.env.DB,access==='staff'||['me','publish','reply'].includes(operationId))
 c.set('user',user)
 if(access!=='public'&&!user)fail(401,'请先登录 Lilyco')
 if(access==='staff'&&!user?.admin)fail(403,'仅限管理员')
 if(access==='browser'&&user?.client)fail(403,'仅允许网页登录后操作')
 return c.json(await handle(c,c.req.valid('json'),c.req.param('id')))
 })
 }
 const get=(...a)=>route('get',...a),post=(...a)=>route('post',...a)
 const pagination={offset:z.coerce.number().int().min(0).max(100000).default(0),limit:z.coerce.number().int().min(1).max(50).default(20)}
 get('/me','me','登录状态、关注项目和未读数','public',{},z.object({actor:str,admin:bool,projects:z.array(project),kinds:z.array(kind),follows:z.array(project),unread:integer,channels:z.array(channel),tokenExpires:integer.nullable()}),async c=>{
 const u=actor(c)
 const meta=u?await one(c,"SELECT (SELECT count(*) FROM inbox i JOIN posts p ON p.id=i.post WHERE i.actor=? AND seen=0 AND p.hidden=0) unread,(SELECT max(expires) FROM tokens WHERE actor=? AND expires>?) tokenExpires",u,u,Date.now()):{unread:0,tokenExpires:null}
 return {actor:u,admin:admin(c),projects,kinds,follows:u?(await all(c,'SELECT project FROM follows WHERE actor=?',u)).map(r=>r.project):[],channels:admin(c)?channels.filter(n=>configuration(c.env,n)):[],...meta}
 })
 get('/posts','feed','按项目、类型、关键词或收藏分页查询','public',{query:z.object({...pagination,project:project.optional(),kind:kind.optional(),q:str.max(80).optional(),saved:z.enum(['1']).optional()})},z.object({items:z.array(content),more:bool}),async c=>{
 const f=c.req.valid('query'),u=actor(c),args=[u,u],terms=['p.hidden=0']
 for(const k of ['project','kind'])if(f[k]){terms.push('p.'+k+'=?');args.push(f[k])}
 if(f.q){terms.push("instr(lower(p.title||' '||p.body),lower(?))>0");args.push(f.q)}
 if(f.saved){if(!u)fail(401,'请先登录');terms.push("EXISTS(SELECT 1 FROM reactions WHERE actor=? AND post=p.id AND action='save')");args.push(u)}
 const rows=await all(c,'SELECT '+publicFields+' FROM posts p WHERE '+terms.join(' AND ')+' ORDER BY p.pinned DESC,p.created DESC,p.id LIMIT ? OFFSET ?',...args,f.limit+1,f.offset)
 return {items:rows.slice(0,f.limit),more:rows.length>f.limit}
 })
 get('/posts/{id}','thread','主题及分页回复','public',{params:param,query:z.object(pagination)},z.object({post:content,items:z.array(reply),more:bool}),async(c,d,i)=>{
 const u=actor(c),{limit,offset}=c.req.valid('query')
 const p=await one(c,'SELECT '+publicFields+' FROM posts p WHERE id=? AND hidden=0',u,u,i)
 if(!p)fail(404,'帖子不存在或已隐藏')
 const rows=await all(c,'SELECT '+replyFields+' FROM replies WHERE post=? AND hidden=0 ORDER BY created,id LIMIT ? OFFSET ?',i,limit+1,offset)
 return {post:p,items:rows.slice(0,limit),more:rows.length>limit}
 })
 post('/posts','publish','发布主题，公告、版本和外部推送仅限管理员','member',{body:body(z.object({project,kind,title:str.max(100),body:str.max(12000),url:str.max(500).default(''),channels:z.array(channel).max(4).default([]),requestId:id}).strict())},receipt,async(c,d)=>{
 const u=actor(c),official=['公告','版本更新'].includes(d.kind)
 if((official&&!admin(c))||(d.channels.length&&!official))fail(403,'官方公告与推送仅限管理员')
 if(d.channels.some(n=>!configuration(c.env,n)))fail(409,'所选渠道未配置')
 if(d.url&&(!admin(c)||!/^https:\/\/(?:[\w-]+\.)*(?:lilyco42\.top|github\.com)\//i.test(d.url)))fail(400,'链接仅支持官方站点或 GitHub')
 const previous=await one(c,'SELECT id FROM posts WHERE author=? AND request_id=?',u,d.requestId)
 if(previous)return previous
 const i=uuid(),now=Date.now()
 const batch=[sql(c,`INSERT INTO posts(id,project,kind,title,body,url,author,official,created,request_id)
 SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM posts WHERE author=? AND created>?)<6 ON CONFLICT(author,request_id) DO NOTHING`,i,d.project,d.kind,text(d.title,0,wasm),text(d.body,1,wasm),d.url,u,+official,now,d.requestId,u,now-600000)]
 for(const n of new Set(d.channels))batch.push(sql(c,'INSERT INTO outbox(post,channel,updated) SELECT id,?,? FROM posts WHERE id=?',n,now,i))
 await c.env.DB.batch(batch)
 return await one(c,'SELECT id FROM posts WHERE author=? AND request_id=?',u,d.requestId)||fail(429,'发帖频繁，请稍后再试')
 })
 post('/posts/{id}/replies','reply','发表回复或回复某条评论','member',{params:param,body:body(z.object({body:str.max(2000),parent:id.nullable().default(null),requestId:id}).strict())},receipt,async(c,d,i)=>{
 const u=actor(c),now=Date.now()
 await sql(c,`INSERT INTO replies(id,post,parent,author,official,body,created,request_id)
 SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM posts WHERE id=? AND hidden=0 AND locked=0)
 AND (? IS NULL OR EXISTS(SELECT 1 FROM replies WHERE post=? AND id=? AND hidden=0))
 AND (SELECT count(*) FROM replies WHERE author=? AND created>?)<12 ON CONFLICT(author,request_id) DO NOTHING`,uuid(),i,d.parent,u,+admin(c),text(d.body,2,wasm),now,d.requestId,i,d.parent,i,d.parent,u,now-60000).run()
 return await one(c,'SELECT id FROM replies WHERE author=? AND request_id=? AND post=?',u,d.requestId,i)||fail(409,'回复过快、主题已锁定或原回复不可用')
 })
 post('/follow','follow','关注或取消项目通知','member',{body:body(z.object({project,active:bool}))},ack,async(c,d)=>{
 const args=[actor(c),d.project]
 if(d.active)args.push(Date.now())
 await sql(c,d.active?'INSERT OR IGNORE INTO follows VALUES(?,?,?)':'DELETE FROM follows WHERE actor=? AND project=?',...args).run()
 return {ok:true}
 })
 post('/posts/{id}/reaction','react','点赞或收藏','member',{params:param,body:body(z.object({action:z.enum(['like','save']),active:bool}))},ack,async(c,d,i)=>{
 await sql(c,d.active?'INSERT OR IGNORE INTO reactions(actor,post,action) SELECT ?,id,? FROM posts WHERE id=? AND hidden=0':'DELETE FROM reactions WHERE actor=? AND action=? AND post=?',actor(c),d.action,i).run()
 return {ok:true}
 })
 get('/notifications','notifications','关注更新、评论和楼中楼提醒','member',{query:z.object(pagination)},z.array(z.object({seq:integer,post:id,reply:id.nullable(),title:str,project,created:integer,seen:integer})),async c=>{
 const {limit,offset}=c.req.valid('query')
 return all(c,'SELECT i.seq,i.post,i.reply,p.title,p.project,i.created,i.seen FROM inbox i JOIN posts p ON p.id=i.post WHERE i.actor=? AND p.hidden=0 ORDER BY seq DESC LIMIT ? OFFSET ?',actor(c),limit,offset)
 })
 post('/notifications/read','markRead','按序号标记已读','member',{body:body(z.object({through:integer.positive()}))},ack,async(c,d)=>{
 await sql(c,'UPDATE inbox SET seen=1 WHERE actor=? AND seq<=?',actor(c),d.through).run();return {ok:true}
 })
 post('/tokens','issueToken','签发或轮换 30 天普通客户端凭证','browser',{body:body(z.object({}))},z.object({token:str,expires:integer}),async c=>{
 const token='lc_'+(uuid()+uuid()).replaceAll('-',''),expires=Date.now()+2592000000
 await c.env.DB.batch([sql(c,'DELETE FROM tokens WHERE actor=? OR expires<=?',actor(c),Date.now()),sql(c,'INSERT INTO tokens VALUES(?,?,?)',await hash(token),actor(c),expires)])
 return {token,expires}
 })
 post('/tokens/revoke','revokeToken','撤销社区客户端凭证','browser',{body:body(z.object({}))},ack,async c=>{
 await sql(c,'DELETE FROM tokens WHERE actor=?',actor(c)).run();return {ok:true}
 })
 post('/posts/{id}/report','report','举报主题或回复','member',{params:param,body:body(z.object({reason:str.min(1).max(240)}))},ack,async(c,d,i)=>{
 await sql(c,'INSERT OR REPLACE INTO reports SELECT id,?,?,? FROM posts WHERE id=? AND hidden=0',actor(c),text(d.reason,2,wasm),Date.now(),i).run();return {ok:true}
 })
 post('/posts/{id}/moderate','moderate','管理主题、跟进反馈、隐藏回复','staff',{params:param,body:body(z.object({action:z.enum(['pin','unpin','lock','unlock','hide','reviewing','planned','resolved','open','hideReply','dismiss']),reply:id.optional()}).strict())},ack,async(c,d,i)=>{
 if(d.action==='hideReply'){
 if(!d.reply)fail(400,'请选择回复')
 await sql(c,"UPDATE replies SET hidden=1 WHERE id=? AND post=?",d.reply,i).run()
 }else if(d.action==='dismiss')await sql(c,'DELETE FROM reports WHERE post=?',i).run()
 else{
 const expr={pin:'pinned=1',unpin:'pinned=0',lock:'locked=1',unlock:'locked=0',hide:'hidden=1'}[d.action]
 await (expr?sql(c,'UPDATE posts SET '+expr+' WHERE id=?',i):sql(c,'UPDATE posts SET status=? WHERE id=?',d.action,i)).run()
 }
 return {ok:true}
 })
 get('/admin','moderation','查看举报与外部投递状态','staff',{},z.object({reports:z.array(z.object({post:id,reason:str,created:integer})),deliveries:z.array(z.object({post:id,channel,state:str,attempts:integer,updated:integer,title:str}))}),async c=>({
 reports:await all(c,'SELECT post,reason,r.created FROM reports r JOIN posts p ON p.id=r.post WHERE hidden=0 ORDER BY r.created DESC LIMIT 60'),
 deliveries:await all(c,"SELECT post,channel,state,attempts,updated,title FROM outbox JOIN posts ON posts.id=post ORDER BY updated DESC LIMIT 80")
 }))
 post('/posts/{id}/sync','sync','人工确认后补发指定渠道','staff',{params:param,body:body(z.object({channel,confirm:z.literal(true)}))},ack,async(c,d,i)=>{
 if(!configuration(c.env,d.channel))fail(409,'渠道未配置')
 const r=await sql(c,`INSERT INTO outbox(post,channel,updated) SELECT id,?,? FROM posts WHERE id=? AND hidden=0 AND official=1
 ON CONFLICT(post,channel) DO UPDATE SET state='pending',updated=excluded.updated,attempts=0,next_at=0 WHERE state IN ('failed','blocked','uncertain')`,d.channel,Date.now(),i).run()
 if(!r.meta.changes)fail(409,'已投递、正在投递或并非有效公告')
 return {ok:true}
 })
 app.doc31('/openapi.json',{openapi:'3.1.0',info:{title:'Lilyco Community API',version:'1.0.0',description:'时间戳为 Unix 毫秒。网页写操作要求同源 JSON。客户端使用 Bearer，不能执行管理操作。'},servers:[{url:origin+'/community/api/v1'}]})
 return app
}
