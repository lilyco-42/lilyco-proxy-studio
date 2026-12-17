"""End-to-end smoke test with generated credentials, never a real subscription."""
from pathlib import Path
from contextlib import ExitStack
import sqlite3, tempfile, subprocess, os, secrets, json, time, socket, sys, http.client
G=1<<30
def port():
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        return s.getsockname()[1]
def start(stack,cmd,path,env):
    proc=subprocess.Popen(cmd,cwd=path,env=dict(os.environ,**env),stdout=subprocess.DEVNULL)
    stack.callback(proc.wait,5)
    stack.callback(proc.terminate)
    return proc
def fetch(p,url,body=None,auth=None,status=200):
    conn=http.client.HTTPConnection('127.0.0.1',p,timeout=5)
    headers={'Content-Type':'application/json'}
    if auth:headers['X-Node-Secret']=auth
    conn.request('GET' if body is None else 'POST',url,json.dumps(body) if body is not None else None,headers)
    res=conn.getresponse()
    data=res.read()
    assert res.status==status,(url.split('/')[1],res.status,status)
    if status!=200:return
    if url.startswith('/sub/') or 'subscribe?' in url:return res.headers,data
    return json.loads(data)
def ready(p):
    for _ in range(80):
        try:
            with socket.create_connection(('127.0.0.1',p),.2):return
        except OSError:time.sleep(.05)
    raise AssertionError('not listening')

def smoke(binary,node):
    with tempfile.TemporaryDirectory() as d,ExitStack() as stack:
        port1,port2=port(),port()
        db=d+'/demo.db'
        start(stack,[str(Path(binary).resolve())],d,dict(PROXY_STUDIO_BIND=f'127.0.0.1:{port1}',PROXY_STUDIO_DB=db))
        ready(port1)
        key=secrets.token_hex(18)
        start(stack,[sys.executable,str(Path(node).resolve())],d,dict(NODE_SYNC_DB=db,NODE_SYNC_SECRET=key,NODE_SYNC_PORT=str(port2)))
        ready(port2)
        c=sqlite3.connect(db)
        c.execute('delete from vpn_pending')
        t=int(time.time())
        token=secrets.token_hex(18)
        uid=c.execute("insert into users(username,uuid,sub_token,plan_name,total_bytes,upload_bytes,download_bytes,expire_at,created_at) values('split_test',?,?,'Go',?,?,?,?,?)",(secrets.token_hex(16),token,1900*G,3*G,231*G,t+180*86400,t)).lastrowid
        def order(i,size,status='paid'):
            c.execute("insert into orders(order_no,user_id,plan_code,plan_name,amount_cny,traffic_gb,duration_days,status,created_at) values(?,?,?,?,30,?,30,?,?)",('TEST'+str(i),uid,'p','Plus' if size>220 else 'Go',size,status,t))
        for i,size in enumerate([220,220,220,800,220,220]):order(i,size)
        c.execute('delete from vpn_pending')
        sql=Path(__file__).with_name('backfill.sql').read_text()
        for _ in range(2):c.executescript(sql)
        def lines():return fetch(port1,'/api/v1/me/'+token)['data']['subscriptions']
        def users():return {x['username']:x['uuid'] for x in fetch(port2,'/users',auth=key)['users']}
        a=lines()
        assert len(a)==6 and a[0]['path']=='/sub/'+token and a[0]['used']==234*G
        assert [s['total']//G for s in a]==[800]+[220]*5
        assert len(set(x['path'] for x in a))==6
        identities=users()
        for line in a:
            h,b=fetch(port1,line['path']+'?format=clash')
            assert 'total='+str(line['total']) in h['subscription-userinfo']
            name,uuid=c.execute("select username,uuid from vpn_lines where part_id=?",(line['id'],)).fetchone()
            assert identities[name]==uuid and uuid.encode() in b
        child=a[-1]
        path=child['path']
        fetch(port1,'/api/v1/me/'+path[5:],status=404)
        def change(action,owner=token,status=200):
            fetch(port1,'/api/v1/me/subscriptions/change',dict(id=child['id'],sub_token=owner,action=action,label='Phone'),status=status)
        change('pause',path[5:],404)
        change('rename')
        assert lines()[-1]['label']=='Phone'
        change('pause')
        assert name not in users() and 'split_test' in users()
        change('resume')
        change('reset')
        assert users()[name]!=uuid
        fetch(port1,path,status=404)
        def report(size):
            fetch(port2,'/traffic',dict(usage=[dict(username=name,up=1,down=size-1)]),key)
        report(G)
        assert lines()[-1]['used']==G and lines()[0]['used']==234*G
        report(230*G)
        assert name not in users() and lines()[-1]['used']==220*G and lines()[1]['used']==0
        for i,st in [(7,'paid'),(8,'pending')]:
            order(i,220,st)
            if st=='pending':
                c.commit()
                assert len(lines())==7
                c.execute("update orders set status='paid' where order_no='TEST8'")
            c.execute("update users set total_bytes=total_bytes+?,expire_at=expire_at+2592000 where id=?",(220*G,uid))
            c.commit()
            assert len(lines())==i and abs(lines()[-1]['expires']-t-2592000)<60
            assert lines()[0]['expires']==t+180*86400
        assert len(set(r[0] for r in c.execute('select uuid from vpn_lines where id=?',(uid,))))==8
        print('PASS: backfill x2, six links, ACL, rename, pause/resume, reset, sync, traffic isolation, two checkout paths')
if __name__=='__main__':smoke(*sys.argv[1:])
