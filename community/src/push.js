export const channels=['telegram','discord','qq','github']
export function configuration(env, channel){
 if(!channels.includes(channel))return null
 try{
 const x=JSON.parse(env['PUSH_'+channel.toUpperCase()])
 if(!x.enabled)return null
 if(channel==='telegram'&&/^\d+:[\w-]+$/.test(x.token)&&x.chat)return x
 if(channel==='discord'&&/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w.-]+$/.test(x.webhook))return x
 if(channel==='github'&&x.token&&x.repositoryId&&x.categoryId)return x
 if(channel==='qq'&&x.token&&/^\d+$/.test(String(x.group))&&/^https:\/\/[\w.-]+(?::\d+)?(?:\/[\w.-]+)*$/.test(x.endpoint))return x
 }catch{}
 return null
}
export async function deliver(channel,x,p,send=fetch){
 const link='https://lilyco42.top/community/?post='+encodeURIComponent(p.id)
 const title='【'+p.project+'】'+p.title
 const text=title+'\n\n'+p.body.slice(0,700)+(p.body.length>700?'…':'')+'\n\n查看原文与回复 '+link
 let url,body
 const headers={'Content-Type':'application/json'}
 if(channel==='telegram'){
 url='https://api.telegram.org/bot'+x.token+'/sendMessage'
 body={chat_id:x.chat,text,link_preview_options:{is_disabled:true}}
 }else if(channel==='discord'){
 url=x.webhook+'?wait=true';body={content:text,allowed_mentions:{parse:[]},flags:4}
 }else if(channel==='qq'){
 url=x.endpoint+'/send_group_msg';headers.Authorization='Bearer '+x.token
 body={group_id:Number(x.group),message:[{type:'text',data:{text}}],auto_escape:true}
 }else if(channel==='github'){
 url='https://api.github.com/graphql';headers.Authorization='Bearer '+x.token;headers['User-Agent']='Lilyco-Community'
 body={query:'mutation Publish($input:CreateDiscussionInput!){createDiscussion(input:$input){discussion{id url}}}',variables:{input:{repositoryId:x.repositoryId,categoryId:x.categoryId,title,body:text.replaceAll('@','＠'),clientMutationId:p.id}}}
 }else return 'blocked'
 const response=await send(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(12000)})
 if(response.status===429)return 'retry'
 if(!response.ok)return response.status>=500?'uncertain':'failed'
 const data=await response.json()
 const ok=channel==='telegram'?data.ok&&data.result?.message_id:channel==='discord'?data.id:channel==='qq'?data.retcode===0&&data.status==='ok':data.data?.createDiscussion?.discussion?.id
 return ok?'sent':'failed'
}
export async function drain(env,send=fetch){
 const db=env.DB, now=Date.now()
 await db.prepare("UPDATE outbox SET state='uncertain' WHERE state='sending' AND updated<?").bind(now-300000).run()
 const jobs=(await db.prepare("SELECT o.*,p.id,p.title,p.body,p.project FROM outbox o JOIN posts p ON p.id=o.post WHERE p.hidden=0 AND p.official=1 AND o.state IN ('pending','retry') AND o.next_at<=? ORDER BY o.updated LIMIT 8").bind(now).all()).results
 for(const job of jobs){
 const claim=await db.prepare("UPDATE outbox SET state='sending',updated=?,attempts=attempts+1 WHERE post=? AND channel=? AND state IN ('pending','retry') AND EXISTS(SELECT 1 FROM posts WHERE id=? AND hidden=0)").bind(now,job.id,job.channel,job.id).run()
 if(!claim.meta.changes)continue
 let state='uncertain'
 try{
 const cfg=configuration(env,job.channel)
 state=cfg?await deliver(job.channel,cfg,job,send):'blocked'
 if(state==='retry'&&job.attempts>=4)state='failed'
 }catch{}
 await db.prepare("UPDATE outbox SET state=?,updated=?,next_at=? WHERE post=? AND channel=? AND state='sending'").bind(state,Date.now(),now+300000*(2**job.attempts),job.id,job.channel).run()
 }
}
