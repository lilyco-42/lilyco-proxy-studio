import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const js=readFileSync(new URL('../../web/public/campus/account.js',import.meta.url),'utf8');
const validate=runInNewContext(js.slice(js.indexOf('function alipayLink'),js.indexOf('function alipay(html)'))+';alipayLink',{URL});
const id='AP'+'A'.repeat(24);
const base='https://lilyco42.top/campus/';
const url=new URL('https://openapi.alipay.com/gateway.do');
url.search=new URLSearchParams({method:'alipay.trade.page.pay',sign:'dummy',notify_url:base+'api/payments/alipay/notify',
  return_url:base+'account.html#topup',biz_content:JSON.stringify({out_trade_no:id,total_amount:'10.00'})});
assert.equal(validate(url.href,id,10).href,url.href);
assert.throws(()=>validate(url.href,id,20));
assert.throws(()=>validate(url.href,id+'B',10));
assert.throws(()=>validate(url.href.replace('alipay.com','example.com'),id,10));
assert.throws(()=>validate(url.href+'&sign=again',id,10));
url.searchParams.set('notify_url','https://example.com');
assert.throws(()=>validate(url.href,id,10));
console.log('PASS checkout URL, amount, order and callback checks');
