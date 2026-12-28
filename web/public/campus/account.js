"use strict";
(function(){try{const m=localStorage.getItem("lyco.mode");if(m==="light"||m==="dark")document.documentElement.dataset.mode=m;}catch{}})();
const el = id => document.getElementById(id);
const sessionKey = "campus_session_v1";
const token = () => localStorage.getItem(sessionKey) || "";
const notice = msg => {
  const n = el("notice");
  n.textContent = msg;
  if (msg && n.getBoundingClientRect().top < 0) n.scrollIntoView({ behavior: "smooth", block: "nearest" });
};
const payment = msg => { el("paystatus").textContent = msg; };
let account, pending, locked = false;
const packs = {};
const methods = {alipay:"支付宝", afdian:"爱发电", stripe:"Stripe"};

async function api(path, body) {
  const before = token();
  const headers = {"Content-Type":"application/json"};
  if (before) headers.Authorization = "Bearer " + before;
  const res = await fetch("/campus/api/" + path, {
    method:body ? "POST" : "GET", headers, credentials:"omit", cache:"no-store",
    redirect:"error", body:body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => null);
  if (token() !== before) throw Error("账号已改变，请刷新页面。");
  if (!res.ok || !data || data.ok === false) {
    if (res.status === 401 && before && path==="me") {
      localStorage.removeItem(sessionKey);
      location.reload();
    }
    throw Error(typeof data?.detail === "string" ? data.detail : "请求未完成，请稍后重试（"+res.status+"）");
  }
  return data;
}

function task(id, event, fn, report=notice) {
  el(id).addEventListener(event, async e=>{
    e.preventDefault();
    if (locked) return;
    const btn = e.submitter || el(id);
    locked = true; btn.disabled = true;
    try { await fn(e); }
    catch (err) { report(err.message); }
    finally { locked=false; btn.disabled=false; if(account) el("buy").disabled=account.blockBuy; }
  });
}
function mode() {
  const signup = location.hash==="#register";
  el("mailfield").hidden=!signup; el("emailhint").hidden=signup;
  el("formtitle").textContent=signup?"注册校园跑账号":"登录";
  el("switch").textContent=signup?"已有账号，去登录":"注册新账号";
  el("switch").href=signup?"#login":"#register";
  el("submit").textContent=signup?"注册并登录":"登录";
  el("pass").autocomplete=signup?"new-password":"current-password";
  el("pass").minLength=signup?8:1;
  if (location.hash==="#topup") el(token()?"topup":"auth").scrollIntoView();
}
window.addEventListener("hashchange", mode);
window.addEventListener("storage",e=>{if(e.key===sessionKey || !e.key)location.reload();});
task("login","submit",async()=>{
  const signup = location.hash==="#register";
  const form=new FormData(el("login"));
  const body={username:form.get("username").trim(),password:form.get("password")};
  if (signup) {
    if(!/^[A-Za-z0-9_-]{3,32}$/.test(body.username)) throw Error("用户名需为 3–32 位字母、数字、下划线或短横线。");
    body.email=form.get("email").trim();
    notice("正在完成注册校验，请稍候…");
    const c=await api("register/challenge");
    if(!c.challenge || !(c.min_age>=0 && c.min_age<60))throw Error("注册校验失败，请重试。");
    body.challenge=c.challenge;
    await new Promise(r=>setTimeout(r,c.min_age*1000+300));
  }
  const data=await api(signup?"register":"login",body);
  if(!data.token)throw Error("请重新登录。");
  localStorage.setItem(sessionKey,data.token);
  location.reload();
});
el("logout").onclick=()=>{localStorage.removeItem(sessionKey);location.reload();};

async function load() {
  if(!token()){el("auth").hidden=false;notice("");mode();return;}
  const me=await api("me");
  account={name:me.username,id:me.account_id,blockBuy:true};
  el("profile").hidden=false;el("auth").hidden=true;
  el("username").textContent=account.name;
  el("balance").textContent=me.points.balance;
  el("paid").textContent=me.points.paid_balance;
  el("buy").disabled=true;
  el("entries").replaceChildren();
  for(const r of (me.points.entries||[]).slice(0,10)){
    const row=document.createElement("div");row.className="row";
    const name=document.createElement("span"), amount=document.createElement("b");
    name.textContent=(r.created_at||"").slice(0,10)+" · "+r.reason;
    amount.textContent=(r.delta>0?"+":"")+r.delta;
    row.append(name,amount);el("entries").append(row);
  }
  el("ledger").hidden=!el("entries").childElementCount;
  const card=await api("paodou/entitlement");
  el("entitlement").textContent=card.active?"有效至 "+new Date(card.expires_at).toLocaleDateString("zh-CN"):"尚未开通或已到期";
  account.blockBuy=card.active || me.points.paid_balance<300;
  el("buy").textContent=card.active?"畅跑卡使用中":account.blockBuy?"开通需 300 实付积分":"用 300 实付积分开通 120 天";
  el("buy").disabled=account.blockBuy;
  notice("");
}
task("refresh","click",load);
task("buy","click",async()=>{
  if(account.blockBuy||!confirm("为 "+account.name+" 支付 300 实付积分（30 元）开通 120 天畅跑月卡（买 1 个月送 3 个月）？"))return;
  await api("points/purchase",{product:"paodou_6m"});
  await load();notice("畅跑卡权益已更新。");
});
task("redeem","submit",async()=>{
  const code=new FormData(el("redeem")).get("code").trim();
  if(!code || !confirm("确认兑换到 "+account.name+"？"))return;
  await api("redeem",{code});el("redeem").reset();await load();notice("已兑换，请核对权益。");
});

function showAmounts(){
  const list=packs[el("channel").value]||[];
  el("amount").replaceChildren(...list.map((p,i)=>new Option("¥"+p.price_cny+" · "+p.points_credit+" 积分",String(i))));
}
el("channel").onchange=showAmounts;
function pendingKey(){return "campus-payment-"+account.id;}
function showPending(p){
  pending=p;
  el("pending").hidden=!p;
  if(!p){sessionStorage.removeItem(pendingKey());return;}
  sessionStorage.setItem(pendingKey(),JSON.stringify(p));
  el("quote").textContent=methods[p.channel]+" · ¥"+p.price+" · "+p.credit+" 积分 · "+account.name;
  el("checkout").hidden=true;
}
async function setupPayment(){
  const entries=await Promise.all(Object.keys(methods).map(async channel=>{
    try {
      const d=await api("payments/"+channel);
      if(!d.configured)return;
      const list=channel==="alipay" ? (d.environment==="production"?d.topup_tiers_cny.map(n=>({price_cny:Number(n),points_credit:Number(n)*Number(d.points_per_cny)})):[]) : d.packs;
      if(!list?.length)return;
      packs[channel]=list;
      return new Option(methods[channel],channel);
    } catch { return null; }
  }));
  el("channel").replaceChildren(...entries.filter(Boolean));
  showAmounts();
  el("pay").hidden=!el("channel").length;
  el("payhint").textContent=el("pay").hidden?"支付渠道暂不可用，请稍后刷新。":"充值到 "+account.name+"。支付后回到本页核验，请勿重复付款。";
  const p=sessionStorage.getItem(pendingKey());
  if(p)showPending(JSON.parse(p));
}
function alipayLink(raw,id,amount){
  const url=new URL(raw);
  const q=url.searchParams;
  const origin="https://lilyco42.top/campus/";
  if(url.origin!=="https://openapi.alipay.com" || url.pathname!=="/gateway.do" ||
     url.username || url.password || url.hash || !q.get("sign") ||
     new Set(q.keys()).size!==Array.from(q.keys()).length ||
     q.get("method")!=="alipay.trade.page.pay" ||
     q.get("return_url")!==origin+"account.html#topup" ||
     q.get("notify_url")!==origin+"api/payments/alipay/notify")
    throw Error("支付宝地址校验失败");
  const order=JSON.parse(q.get("biz_content"));
  if(order?.out_trade_no!==id || Number(order.total_amount)!==amount)
    throw Error("支付宝金额或订单号不匹配");
  return url;
}
function alipay(html){
  const src=new DOMParser().parseFromString(html,"text/html").querySelector("form");
  if(!src || src.method!=="post" || src.action.split("?")[0]!=="https://openapi.alipay.com/gateway.do")throw Error("支付宝地址校验失败");
  const form=document.createElement("form");form.method="post";form.action=src.action;form.target="_blank";form.rel="noopener noreferrer";
  for(const field of src.querySelectorAll("input[name]")){
    const input=document.createElement("input");input.type="hidden";input.name=field.name;input.value=field.value;form.append(input);
  }
  document.body.append(form);
  return ()=>HTMLFormElement.prototype.submit.call(form);
}
task("pay","submit",async()=>{
  const channel=el("channel").value;
  const p=packs[channel][Number(el("amount").value)];
  if(!confirm((pending?"上笔订单尚未核验，请先确认未付款。\n":"")+"确认给 "+account.name+" 充值 ¥"+p.price_cny+"，到账 "+p.points_credit+" 积分？"))return;
  const refKey="campus-ref-"+account.id+"-"+channel+"-"+p.price_cny;
  const reference=sessionStorage.getItem(refKey)||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
  sessionStorage.setItem(refKey,reference);
  const ali=channel==="alipay",af=channel==="afdian";
  const r=await api("payments/"+channel+(ali?"/topups":"/intents"),ali?{amount_cny:p.price_cny,reference}:{product:p.product,reference});
  const id=af?r.intent_id:r.order_no;
  if(!id || !/^[A-Za-z0-9_-]+$/.test(id))throw Error("订单校验失败。");
  let url,submit;
  if(ali){
    if(r.environment!=="production"||!/^AP[A-F0-9]{24}$/.test(id)||Number(r.amount_cny)!==p.price_cny||Number(r.points_credit)!==p.points_credit)throw Error("支付宝订单校验失败");
    if(typeof r.payment_html!=="string")throw Error("收银台数据缺失");
    if(r.payment_html.startsWith("https://"))url=alipayLink(r.payment_html,id,p.price_cny);
    else submit=alipay(r.payment_html);
  }else{
    url=new URL(af?r.automatic_checkout_url:r.url);
    if(url.username||url.password||url.protocol!=="https:"||url.port)throw Error("付款地址校验失败");
    if(af){
      if(!["afdian.com","afdian.net"].includes(url.hostname)||url.pathname!=="/order/create"||url.searchParams.get("custom_order_id")!==id||!r.automatic_binding||Number(r.price_cny)!==Number(p.price_cny)||Number(r.points_credit)!==Number(p.points_credit))throw Error("爱发电订单校验失败");
    }else if(url.hostname!=="checkout.stripe.com")throw Error("Stripe 地址校验失败");
  }
  showPending({id,channel,price:p.price_cny,credit:p.points_credit,refKey});
  const a=el("checkout");a.hidden=false;a.href=url?.href||"#topup";
  a.onclick=submit?e=>{e.preventDefault();submit();}:null;
  payment("请点击打开收银台，完成支付后返回核对。");
},payment);
task("check","click",async()=>{
  const {channel,id,refKey}=pending;
  if(!Object.hasOwn(methods,channel)||!/^[A-Za-z0-9_-]+$/.test(id))throw Error("请核对订单");
  const r=await api("payments/"+channel+(channel==="afdian"?"/intents/":"/orders/")+id+"/check",{});
  if(r.status==="paid"){
    sessionStorage.removeItem(refKey);showPending(null);await load();payment("充值已到账，余额已更新。");
  }else payment("暂未确认到账，若已支付请稍后再查询，不要重复付款。");
},payment);
load().then(()=>{mode();if(account)return setupPayment()}).catch(e=>{
  notice(e.message+" 请刷新页面重试。");el("auth").hidden=!!account;
});
