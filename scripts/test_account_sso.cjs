const {chromium}=require('playwright-core');
const {createRequire}=require('node:module'), assert=require('node:assert/strict');
const root=process.env.HOME,moji=process.env.MOJI_ROOT||root+'/work/moji-site',req=createRequire(moji+'/package.json');
const {Miniflare,convertV4MiniflareOptions}=req('miniflare'), {build}=req('esbuild');
const {randomBytes,createHash}=require('node:crypto');
const studio='http://127.0.0.1:49384', hub='https://lilyco42.top', issuer='https://moji.lilyco42.top/api/lilyco';
const appdirs={music:process.env.MUSIC_ROOT||root+'/code/lyco-music-account-work/apps/desktop',moji,cutout:process.env.CUTOUT_ROOT||root+'/work/cutout-gallery'};
(async()=>{
const bundle=await build({stdin:{contents:'import {Hono} from "hono";import {createLilycoIssuer} from "./functions/api/_lib/lilyco-issuer";export default new Hono().route("/api/lilyco",createLilycoIssuer());',resolveDir:moji},bundle:true,write:false,format:'esm'});
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-12-01',r2Buckets:['WISHES'],bindings:{LILYCO_STORE:'r2',LILYCO_STUDIO_SSO:'1'},async outboundService(r){
 const u=new URL(r.url);assert.equal(u.href,hub+'/api/v1/account/token');
 const res=await fetch(studio+u.pathname,{method:'POST',body:await r.text(),headers:{'Content-Type':'application/json'}});
 return new Response(await res.text(),{status:res.status,headers:{'Content-Type':'application/json'}})
}}));
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server']});
const p=await b.newPage({locale:'zh-CN'});p.setDefaultTimeout(9000);
const logout=[],errors=[];const failMusic=process.env.TEST_LOGOUT_FAILURE==="1";
p.on('pageerror',e=>errors.push(e.message));
// Chromium follows real redirects outside Playwright's request handler.
// Re-enter routing for each hop and keep DNS disabled throughout the test.
function redirect(route,url,headers){
 const cookie=headers['set-cookie'];
 return route.fulfill({status:200,headers:cookie?{'set-cookie':cookie}:{},contentType:'text/html',body:'<script>location.replace('+JSON.stringify(url)+')</script>'});
}
await p.route('**/*',async route=>{
 const r=route.request(),u=new URL(r.url()),sub=u.hostname.split('.')[0],path=u.pathname;
 if(u.origin===hub){
   const headers=await r.allHeaders();
   const res=await fetch(studio+path+u.search,{method:r.method(),headers:{cookie:headers.cookie||'',origin:headers.origin||hub,'content-type':headers['content-type']||'application/json','accept-encoding':'identity'},body:r.postData()??undefined,redirect:'manual'});
   const h=Object.fromEntries(res.headers);delete h['transfer-encoding'];delete h['content-length'];delete h['content-encoding'];
   if(res.status===303)return redirect(route,res.headers.get("location"),h);
   return route.fulfill({status:res.status,headers:h,body:Buffer.from(await res.arrayBuffer())});
 }
 if(path.endsWith('/lilyco-logout.html') && appdirs[sub]) return route.fulfill({path:appdirs[sub]+'/public/lilyco-logout.html'});
 if(path.endsWith('/logout')) {logout.push(sub+path);return route.fulfill({status:failMusic&&sub==='music'?500:200,json:{ok:true}})}
 if(r.url().startsWith(issuer+'/')){
   const res=await mf.dispatchFetch(r.url(),{redirect:'manual',headers:{Cookie:(await r.allHeaders()).cookie||''}});
   if(res.status===303)return redirect(route,res.headers.get("location"),Object.fromEntries(res.headers));
   return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
 }
 if(path.endsWith('/callback') && appdirs[sub])return route.fulfill({contentType:'text/html',body:'callback'});
 return route.abort();
});
async function widths(){
 for(const width of [320,390,768,1440]){
 await p.setViewportSize({width,height:880});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'overflow '+width);
 }}
try{
let id;
await p.goto(hub+'/account/?from=password');
await p.locator('#email-address').waitFor();
await widths();
for(const client_id of ['moji','music','cutout']){
 const state=randomBytes(32).toString('base64url'), code_verifier=randomBytes(32).toString('base64url');
 const url=issuer+'/authorize?'+new URLSearchParams({client_id,state,code_challenge:createHash('sha256').update(code_verifier).digest('base64url')});
 await p.goto(url,{waitUntil:"commit"});
 if(!id){
 await p.locator('#login-account').waitFor(); await widths();
 await p.locator('#login-account').fill('buyer');await p.locator('#login-password').fill(failMusic ? process.env.NEXT_PASS : process.env.TEST_PASS);
 await p.getByRole('button',{name:'登录',exact:true}).click();
 }
 await p.waitForURL(u=>u.hostname===client_id+'.lilyco42.top'&&u.pathname.endsWith('/callback'),{timeout:30000});
 const params=new URL(p.url()).searchParams;
 assert.equal(params.get('state'),state);
 const res=await mf.dispatchFetch(issuer+'/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id,code:params.get('code'),code_verifier})});
 assert.equal(res.status,200);const info=await res.json();assert.ok(info.id);if(id)assert.equal(id,info.id);id=info.id;
 console.log(client_id,'received same verified subject');
}
await p.goto(hub+'/#/resources');await p.getByText('已登录 Lilyco 账号').waitFor();await widths();
assert.equal(await p.getByText('使用 Lilyco 账号登录',{exact:true}).count(),3);
assert.ok(await p.evaluate(()=>!!localStorage.getItem('lilyco42_wallet_session')));
if(!failMusic) {
 await p.locator('#new-password').fill(process.env.NEXT_PASS);
 await p.getByRole('button',{name:'设置密码',exact:true}).click();
 await p.getByText('密码已保存，下次可直接用用户名或邮箱登录。',{exact:true}).waitFor();
}
await p.getByText('退出本浏览器全部应用').click();
if (failMusic) {
 await p.getByText(/未确认退出.*Lyco Music/).waitFor();
 assert.equal(await p.getByText('本浏览器的主站与三个应用均已退出').count(),0);
} else await p.getByText('本浏览器的主站与三个应用均已退出').waitFor();
assert.equal(logout.length,4);
assert.equal(await p.evaluate(()=>localStorage.getItem('lilyco42_wallet_session')),null);
assert.equal(await p.evaluate(async()=> (await fetch('/api/v1/account/session')).status),401);
assert.deepEqual(errors,[]);console.log('one password, 3 apps, 4 widths, local logout and simulated child logout endpoints passed', {failMusic});
}catch(e){console.log('browser errors:',errors.length);throw e} finally{await b.close();await mf.dispose()}
})().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})
