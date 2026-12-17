import React,{useState as S,useEffect as E,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {RadialFillButton,PortalLink} from '@lyco-team/lilyco-ui'
import '@lyco-team/lilyco-ui/styles.css'
import {MessagesSquare,Globe,BookOpen,Music,ShoppingBag,Image,Footprints,Boxes,Search,Bell,Bookmark,Plus,ArrowUpRight,X,MessageCircle,Heart,Pin,ShieldCheck,Code2,Radio,ChevronRight,ArrowLeft,Send,Check,Flag,RefreshCw,Settings2,Lightbulb,LockKeyhole} from 'lucide-react'
import './style.css'
const base='/community/api/v1'
const projects=['Lilyco','闲置集市','校园跑','Lilyco VPN','Lyco Music','墨页漫画','抠图作品库']
const urls=['/','/market/','/campus/','/#/vpn/plans','https://music.lilyco42.top/','https://moji.lilyco42.top/','https://cutout.lilyco42.top/']
const icons=[Boxes,ShoppingBag,Footprints,Globe,Music,BookOpen,Image]
const kinds=['公告','版本更新','讨论','建议','问题反馈','教程']
const labels={open:'待跟进',reviewing:'处理中',planned:'已排期',resolved:'已解决',pin:'置顶',unpin:'取消置顶',lock:'锁定',unlock:'解锁',hide:'隐藏主题',pending:'待推送',sent:'已送达',failed:'失败',retry:'等待重试',uncertain:'待核实',blocked:'配置缺失',sending:'发送中'}
const networks={telegram:'Telegram',qq:'QQ 群',discord:'Discord',github:'GitHub Discussions'}
const empty={channels:[],follows:[],actor:'',admin:false,unread:0}
const date=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const name=x=>x.official?'Lilyco 官方':'成员 · '+x.author.slice(0,7)
const read=()=>new URLSearchParams(location.search).get('post')
async function api(path,data){
 const res=await fetch(base+path,{cache:'no-store',method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined})
 const v=await res.json().catch(()=>null)
 if(!res.ok||!v)throw Error(v?.message||'社区暂时无法连接，请稍后重试')
 return v
}
function Sheet({title,close,children}){
 const ref=useRef()
 E(()=>{const d=ref.current;d.showModal();return()=>d.close()},[])
 return <dialog ref={ref} onCancel={close}><div className="row"><h2>{title}</h2><button onClick={close} aria-label="关闭"><X/></button></div>{children}</dialog>
}
function Project({i}){const Icon=icons[i]||Boxes;return <span className={'logo c'+i}><Icon size={18}/></span>}
function Meta({p}){
 return <div className="meta">{p.pinned===1&&<Pin size={14}/>}<b>{p.project}</b><span className={'pill '+(p.official?'official':'')}>{p.kind}</span>{['问题反馈','建议'].includes(p.kind)&&<span className="tag">{labels[p.status]}</span>}<time>{date(p.created)}</time></div>
}
function Docs({me,mutate,reload}){
 const [doc,load]=S(null),[secret,show]=S('')
 E(()=>{api('/openapi.json').then(load).catch(()=>load(false))},[])
 return <div className="stack"><p>OpenAPI 3.1 · 客户端使用 Authorization: Bearer 凭证。时间戳为毫秒，分页使用 offset 和 limit。发帖与回复时请用 UUID 作为 requestId，重试沿用原值。</p>
 <a className="primary" href={base+'/openapi.json'} target="_blank" rel="noreferrer">打开 OpenAPI JSON <ArrowUpRight/></a>
 {me.actor?<><p>{me.tokenExpires>Date.now()?'客户端凭证有效至 '+date(me.tokenExpires):'可签发一个 30 天有效的社区凭证，不授予管理权限。'}</p>
 <div className="tools"><button onClick={()=>{if(confirm('签发后旧凭证立即失效。新凭证仅显示一次，请保存在客户端的安全存储中。'))mutate('/tokens',{},v=>{show(v.token);reload()})}}>签发或轮换</button><button onClick={()=>{if(confirm('撤销社区客户端凭证？'))mutate('/tokens/revoke',{},()=>{show('');reload()})}}>撤销凭证</button></div>{secret&&<><code>{secret}</code><button onClick={()=>show('')}>隐藏凭证</button></>}</>:<p>登录后可管理独立客户端凭证。</p>}
 {doc===false&&'接口文档暂不可用'}
 {doc&&Object.entries(doc.paths).flatMap(([p,ops])=>Object.entries(ops).map(([method,v])=><details key={method+p}><summary><b>{method.toUpperCase()}</b> {p}</summary><p>{v.summary}</p><code>{JSON.stringify(v,null,2)}</code></details>))}</div>
}
function App(){
 const [me,M]=S(empty),[proj,P]=S(''),[kind,K]=S(''),[search,Q]=S(''),[term,T]=S(''),[view,V]=S('feed'),[offset,F]=S(0),[post,I]=S(read),[data,D]=S(null),[err,A]=S(''),[version,U]=S(0),[modal,B]=S(''),[notice,N]=S(''),[busy,W]=S(false),[parent,R]=S(null),[draft,H]=S(''),[type,Y]=S('讨论'),[selected,L]=S([]),[target,Z]=S('Lilyco')
 const timer=useRef(),lock=useRef(false),request=useRef(''),replyId=useRef('')
 const notify=t=>{N(t);clearTimeout(timer.current);timer.current=setTimeout(()=>N(''),4200)}
 const reload=()=>U(v=>v+1)
 const close=()=>{B('');N('')}
 const signin=()=>B('登录社区')
 function go(id=null,page='feed',channel=proj,filter=kind,q=search){
  const url=new URL(location.href);url.search='';if(id)url.searchParams.set('post',id)
  history.pushState({page,channel,filter,q},'',url);I(id);V(page);P(channel);K(filter);Q(q);T(q);F(0);D(null);R(null);H('');replyId.current='';close();reload();window.scrollTo(0,0)
 }
 E(()=>{
  const back=e=>{const s=e.state||{};I(read());P(s.channel||'');K(s.filter||'');V(s.page||'feed');Q(s.q||'');T(s.q||'');F(0);D(null);R(null);H('');close();reload()}
  window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)
 },[])
 E(()=>{let alive=true
 const update=()=>api('/me').then(x=>{if(alive)M(x)}).catch(e=>{if(alive)notify(e.message)})
 update();const interval=setInterval(()=>{if(!document.hidden)update()},60000)
 window.addEventListener('focus',update)
 return()=>{alive=false;clearInterval(interval);window.removeEventListener('focus',update)}
 },[version])
 E(()=>{
  let alive=true;A('')
  const params=new URLSearchParams({limit:'20',offset})
  if(proj)params.set('project',proj);if(kind)params.set('kind',kind);if(search)params.set('q',search);if(view==='saved')params.set('saved','1')
  api(post?'/posts/'+encodeURIComponent(post)+'?offset='+offset:view==='inbox'?'/notifications?offset='+offset:view==='admin'?'/admin':'/posts?'+params).then(v=>{if(alive)D(v)}).catch(e=>{if(alive)A(e.message)})
  return()=>{alive=false}
 },[version,offset,post,proj,kind,search,view])
 async function mutate(path,d,after=reload){
  if(!me.actor)return signin()
  if(lock.current)return
  lock.current=true;W(true)
  try{const v=await api(path,d);after(v)}catch(e){notify(e.message)}finally{W(false);lock.current=false}
 }
 function compose(which='讨论'){
  if(!me.actor)return signin()
  request.current=crypto.randomUUID();Y(which);Z(proj||projects[0]);L([]);B('发布主题')
 }
 const publish=e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget))
  if(selected.length&&!confirm('确认将公告公开同步到 '+selected.map(n=>networks[n]).join('、')+'？外部消息无法随站内帖子一起撤回。'))return
  mutate('/posts',{...d,project:target,kind:type,requestId:request.current,channels:selected},v=>go(v.id))
 }
 const thread=data?.post
 const moderate=(action,reply)=>{if(!confirm('确认执行'+(labels[action]||'隐藏回复')+'？'))return
 mutate('/posts/'+post+'/moderate',{action,reply},()=>action==='hide'?go():reload())}
 const sync=(id,channel)=>{if(confirm('确认投递到 '+networks[channel]+'？若上次状态不明，请先确认对方没有收到，避免重复发送。'))mutate('/posts/'+id+'/sync',{channel,confirm:true},()=>{reload();notify('已加入推送队列')})}
 const follow=x=>mutate('/follow',{project:x,active:!me.follows.includes(x)})
 const tab=(v)=>{if(v!=='feed'&&!me.actor)return signin();go(null,v,'','','')}
 const controls=(x)=><button className="follow" onClick={()=>follow(x)}>{me.follows.includes(x)?<><Check/> 已关注</>:<><Plus/>关注项目</>}</button>
 const action=(p,a,flag)=>mutate('/posts/'+p.id+'/reaction',{action:a,active:!flag})
 const prevNext=(more)=><div className="row pager">{offset>0&&<button onClick={()=>{F(offset-20);window.scrollTo(0,0)}}>上一页</button>}{more&&<button onClick={()=>{F(offset+20);window.scrollTo(0,0)}}>下一页</button>}</div>
 return <>
 <header><div className="wrap row"><PortalLink href="/" className="brand"><span><MessagesSquare/></span>Lilyco</PortalLink><button className="word" onClick={()=>tab('feed')}>社区</button>
 <form className="search" onSubmit={e=>{e.preventDefault();go(null,'feed',proj,kind,term.trim())}}><Search/><input type="search" placeholder="搜索项目、版本或问题" maxLength={80} value={term} onChange={e=>T(e.target.value)} aria-label="搜索社区"/><button>搜索</button></form>
 <button onClick={()=>tab('inbox')} aria-label="通知" className="bell"><Bell/>{me.unread>0&&<b>{me.unread}</b>}</button>
 <button className="login" onClick={()=>me.actor?B('社区账号'):signin()}>{me.actor?(me.admin?'管理员':'我的'):'登录'}</button>
 <RadialFillButton onClick={()=>compose()} surfaceColor="#4035b8" inkColor="#fff" hoverInkColor="#fff" fillColor="#6254de" className="primary"><Plus/>发帖</RadialFillButton></div></header>
 <div className="wrap layout"><aside><div className="nav">
 <button className={!proj&&view==='feed'?'active':''} onClick={()=>tab('feed')}><Radio/>全部动态</button>
 <button onClick={()=>tab('saved')} className={view==='saved'?'active':''}><Bookmark/>我的收藏</button>
 <small>项目频道</small>
 {projects.map((x,i)=><button className={proj===x?'active':''} key={x} onClick={()=>go(null,'feed',x,'','')}><Project i={i}/>{x}{me.follows.includes(x)&&<i/>}</button>)}
 <small>工具</small>
 {me.admin&&<button onClick={()=>tab('admin')}><Settings2/>管理与同步</button>}
 <button onClick={()=>B('开发者中心')}><Code2/>OpenAPI</button>
 </div></aside>
 <main>
 {err?<div className="box empty">{err}<button onClick={reload}><RefreshCw/>重新加载</button></div>:!data?<div className="box empty">正在加载社区…</div>:post&&thread?<div className="stack">
 <button className="back" onClick={()=>go(null,'feed',thread.project,'','')}><ArrowLeft/>{thread.project} 频道</button>
 <article className="box stack"><Meta p={thread}/><h1>{thread.title}</h1><div className="by">{name(thread)} {thread.official===1&&<ShieldCheck/>}</div><p className="body">{thread.body}</p>
 {thread.url&&<a className="primary" href={thread.url} rel="noopener noreferrer" target="_blank">查看相关页面 <ArrowUpRight/></a>}
 <div className="tools"><button className={thread.liked?'active':''} onClick={()=>action(thread,'like',thread.liked)}><Heart/>{thread.likes} 赞</button>
 <button className={thread.saved?'active':''} onClick={()=>action(thread,'save',thread.saved)}><Bookmark/>{thread.saved?'已收藏':'收藏'}</button>
 {controls(thread.project)}<button onClick={()=>{if(!me.actor)return signin();const reason=prompt('请说明举报原因');if(reason)mutate('/posts/'+post+'/report',{reason},()=>notify('举报已提交'))}}><Flag/>举报</button></div>
 {me.admin&&<div className="tools manage">{[thread.pinned?'unpin':'pin',thread.locked?'unlock':'lock','hide',...(['问题反馈','建议'].includes(thread.kind)?['reviewing','planned','resolved','open']:[])].map(a=><button key={a} onClick={()=>moderate(a)}>{labels[a]}</button>)}
 {thread.official===1&&me.channels.map(n=><button key={n} onClick={()=>sync(post,n)}>同步至 {networks[n]}</button>)}</div>}</article>
 <div className="box stack"><h2>回复 · {thread.replies}</h2>
 {data.items.map(x=><div className="comment" key={x.id}><div className="meta"><b>{name(x)}</b>{x.official===1&&<ShieldCheck/>}<time>{date(x.created)}</time></div>
 {x.parent&&<blockquote>{data.items.find(y=>y.id===x.parent)?.body.slice(0,110)||'回复了此前的评论'}</blockquote>}<p className="body">{x.body}</p>
 <div className="tools">{!thread.locked&&<button onClick={()=>{R(x);document.querySelector('#reply')?.focus()}}>回复</button>}{me.admin&&<button onClick={()=>moderate('hideReply',x.id)}>隐藏</button>}</div></div>)}
 {prevNext(data.more)}
 {thread.locked?<p>此主题已锁定。</p>:<form className="stack" onSubmit={e=>{e.preventDefault();replyId.current||=crypto.randomUUID();mutate('/posts/'+post+'/replies',{body:draft,parent:parent?.id,requestId:replyId.current},()=>{H('');R(null);replyId.current='';F(Math.floor(thread.replies/20)*20);reload()})}}>
 {parent&&<button type="button" onClick={()=>R(null)}>回复 {name(parent)} <X/></button>}
 <textarea id="reply" required maxLength={2000} rows="3" value={draft} onChange={e=>H(e.target.value)} placeholder="写下你的回复…"/>
 <button className="primary" disabled={busy}><Send/>发表回复</button></form>}</div></div>
 :view==='inbox'?<section className="box stack"><div className="row"><h2>我的通知</h2>{data.length>0&&<button onClick={()=>mutate('/notifications/read',{through:data[0].seq})}>标记已读</button>}</div>
 {!data.length&&<p>关注项目后，新公告、版本更新和对你的回复都会出现在这里。</p>}
 {data.map(n=><button className="list" key={n.seq} onClick={()=>go(n.post)}>{!n.seen&&<i/>}{n.reply?'收到回复':'项目更新'} · {n.title}<time>{date(n.created)}</time></button>)}{prevNext(data.length===20)}</section>
 :view==='admin'?<div className="stack"><section className="box stack"><div className="row"><h2>公告推送</h2><button className="primary" onClick={()=>compose('公告')}>发布公告</button></div>
 <p>已启用的渠道可在发布公告和版本更新时选择。仅发送摘要与原帖链接。渠道凭证由部署端管理。</p>
 {Object.entries(networks).map(([n,label])=><div className="row" key={n}><b>{label}</b><span className="pill">{me.channels.includes(n)?'已配置':'未启用'}</span></div>)}</section>
 <section className="box stack"><h2>投递记录</h2>{!data.deliveries.length&&'暂无投递任务'}{data.deliveries.map(d=><div key={d.post+d.channel} className="row"><button onClick={()=>go(d.post)}>{d.title}</button>{networks[d.channel]} · {labels[d.state]}{['failed','blocked','uncertain'].includes(d.state)&&<button onClick={()=>sync(d.post,d.channel)}>补发</button>}</div>)}</section>
 <section className="box stack"><h2>举报处理</h2>{!data.reports.length&&'暂无举报'}{data.reports.map((r,i)=><div className="row" key={i}><button onClick={()=>go(r.post)}>{r.reason}</button><button onClick={()=>mutate('/posts/'+r.post+'/moderate',{action:'dismiss'})}>处理完毕</button></div>)}</section></div>
 :<div className="stack">
 {view==='feed'&&!search&&<section className={'banner '+(proj?'project':'')}><div className="orbit"><span/><span/><span/><MessagesSquare/></div><div><small>LILYCO　/　{proj?'PROJECT':'COMMUNITY'}</small><h1>{proj||'项目动态与交流'}</h1><p>{proj?'关注新版本，参与讨论和问题反馈。':'看更新、提建议，和开发者一起打磨产品。'}</p><div className="tools">{proj?<>{controls(proj)}<a href={urls[projects.indexOf(proj)]}>打开项目 <ArrowUpRight/></a></>:<button onClick={()=>compose(me.admin?'公告':'讨论')}>{me.admin?'发布公告':'发起讨论'}<ArrowUpRight/></button>}</div></div></section>}
 {search&&<div className="row"><b>搜索「{search}」</b><button onClick={()=>go(null,'feed',proj,kind,'')}>清除 <X/></button></div>}
 {view==='saved'&&<h2>我的收藏</h2>}
 <div className="filters">{['',...kinds].map(k=><button className={kind===k?'active':''} key={k} onClick={()=>go(null,view,proj,k,search)}>{k||'全部'}</button>)}</div>
 {view==='feed'&&!search&&!proj&&!kind&&<div className="box guide"><span className="logo c1"><ShoppingBag/></span><div><small>项目指南 · 闲置集市</small><h3>实物、虚拟商品和服务如何交易？</h3><p>了解交付方式、积分结算与售后流程。</p></div><button onClick={()=>B('集市交易指南')}>阅读<ChevronRight/></button></div>}
 {!data.items?.length&&<section className="box empty"><MessagesSquare/><h3>{search?'没有匹配的帖子':view==='saved'?'还没有收藏':'这里还没有'+(kind||'帖子')}</h3><p>{view==='saved'?'在主题页点击收藏，方便以后查找。':'有想法或遇到了问题？欢迎发帖交流。'}</p><button onClick={()=>compose(kind&&!['公告','版本更新'].includes(kind)?kind:'讨论')}>发起讨论 <ArrowUpRight/></button></section>}
 {data.items?.map(p=><button className="box post stack" key={p.id} onClick={()=>go(p.id)}><Meta p={p}/><h2>{p.title}</h2><p>{p.body.slice(0,180)}</p><div className="meta">{name(p)}<time/><Heart/>{p.likes}<MessageCircle/>{p.replies}</div></button>)}
 {prevNext(data.more)}</div>}
 </main>
 <aside className="right"><section className="box stack"><h3>快捷发布</h3>{['问题反馈','建议','教程'].map(x=><button className="row" key={x} onClick={()=>compose(x)}>{x}<ChevronRight/></button>)}</section>
 <section className="box stack"><h3><Lightbulb/> 社区约定</h3><p>反馈问题时带上版本和复现步骤。请勿公开账号、订阅链接、卡密或他人的个人信息。</p><button onClick={()=>B('开发者中心')}><Code2/>开发者中心</button></section></aside>
 </div>
 {modal&&<Sheet title={modal} close={close}>
 {modal==='登录社区'&&<div className="stack"><p>使用主站账号发帖、回复和订阅项目。登录后返回此页面即可。</p><a href="/account/?from=resources" target="_blank" rel="noopener" className="primary">前往 Lilyco 登录 <ArrowUpRight/></a><button onClick={()=>{close();reload()}}>我已登录</button></div>}
 {modal==='社区账号'&&<div className="stack"><p>{me.admin?'官方管理员':'社区成员'} · {me.actor.slice(0,7)}</p><p>已关注　{me.follows.join('、')||'暂未关注项目'}</p><button onClick={()=>B('开发者中心')}>管理客户端凭证</button><a href="/#/resources">账号中心</a></div>}
 {modal==='集市交易指南'&&<div className="stack"><p>实物支持面交或包邮。虚拟卡密、软件授权和资源链接由系统自动交付，人工服务由卖家登记交付。</p><p>只使用实付积分，验收后再确认。成交后卖家获得 80%，平台收取 20%。有争议时请从订单申请售后。</p><a className="primary" href="/market/">进入集市 <ArrowUpRight/></a><button onClick={()=>go(null,'feed','闲置集市','','')}>进入讨论频道</button></div>}
 {modal==='开发者中心'&&<Docs me={me} mutate={mutate} reload={reload}/>}
 {modal==='发布主题'&&<form className="stack" onSubmit={publish}>
 <div className="row"><label>项目<select value={target} onChange={e=>Z(e.target.value)}>{projects.map(x=><option key={x}>{x}</option>)}</select></label><label>类型<select value={type} onChange={e=>{Y(e.target.value);L([])}}>{kinds.slice(me.admin?0:2).map(x=><option key={x}>{x}</option>)}</select></label></div>
 <input name="title" required maxLength={80} placeholder="一句话概括主题"/>
 <textarea name="body" rows={8} required maxLength={5000} placeholder="写下更新内容、复现步骤或你的想法…"/>
 {me.admin&&<input name="url" type="url" placeholder="相关链接（Lilyco 或 GitHub，可选）"/>}
 {me.admin&&['公告','版本更新'].includes(type)&&<fieldset><legend>同步公告摘要</legend>{!me.channels.length&&<small>外部渠道未配置，本次仅站内通知。</small>}{me.channels.map(n=><label key={n}><input type="checkbox" checked={selected.includes(n)} onChange={e=>L(e.target.checked?[...selected,n]:selected.filter(a=>a!==n))}/>{networks[n]}</label>)}</fieldset>}
 <button className="primary" disabled={busy}>{busy?'发布中…':'确认发布'}</button></form>}
 {notice&&<div role="status">{notice}</div>}
 </Sheet>}
 {!modal&&notice&&<div role="status">{notice}</div>}
 </>
}
createRoot(document.getElementById('root')).render(<App/>)
