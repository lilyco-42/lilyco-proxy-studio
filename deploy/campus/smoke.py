"""Exercise the campus transaction path without real users, payments or a writable production DB."""
import json, asyncio, tempfile, os, secrets, sqlite3, sys
from pathlib import Path
import httpx
async def run():
    with tempfile.TemporaryDirectory() as root:
        os.environ.update(BILLING_BASE=root, BILLING_SECRET=secrets.token_hex(32))
        Path(root,'logs').mkdir()
        Path(root,'vendor').symlink_to('/opt/studio-billing/vendor')
        with sqlite3.connect(Path(root,'billing.db')) as dst:
            for sql in json.load(sys.stdin):
                dst.execute(sql)
        import origin
        l=origin.ledger
        assert l.DB_PATH==Path(root,'billing.db')
        l.newapi_bridge=None
        transport=httpx.ASGITransport(app=origin.app)
        async with httpx.AsyncClient(transport=transport,base_url='http://localhost/api/',headers={'User-Agent':'Mozilla/5.0'}) as client:
            async def call(path,body=None,auth=None):
                headers={'Authorization':'Bearer '+auth} if auth else {}
                r=await client.request('GET' if body is None else 'POST',path,json=body,headers=headers)
                if r.status_code!=200: raise ValueError(path,r.status_code,str(r.json().get('detail',''))[:65])
                return r.json()
            async def signup(name):
                cred=dict(username=name,password=secrets.token_hex(16))
                c=await call('register/challenge')
                await asyncio.sleep(c['min_age']+.2)
                await call('register',dict(**cred,challenge=c['challenge']))
                return (await call('login',cred))['token']
            seller=await signup('testSeller')
            buyer=await signup('testBuyer')
            assert (await call('me',auth=buyer))['points']['balance']==0
            db=l.db()
            l.adjust_points(db,2,500,'test')
            db.close()
            order={'product':'paodou_6m','reference':'smoke-test-card-01'}
            await call('points/purchase',order,buyer)
            assert (await call('paodou/entitlement',auth=buyer))['active']
            pts=[dict(bdLongitude=110,bdLatitude=y,wgsLongitude=110,wgsLatitude=y) for y in (30,30.001)]
            await call('routes',dict(name='test',price=20,route={'points':pts}),seller)
            await call('routes/1/buy',{},buyer)
            assert (await call('routes/1/buy',{},buyer))['idempotent']
            await call('routes/1/download',{},buyer)
            assert (await call('me',auth=buyer))['points']['paid_balance']==30
            assert (await call('me',auth=seller))['points']['balance']==18
            print('PASS register/login/card/upload/purchase/retry/download/balances')
asyncio.run(run())
