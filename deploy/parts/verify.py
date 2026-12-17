"""Verify on the server over loopback. Only print public counters."""
import http.client, json, sqlite3, pathlib, subprocess, time, sys
def read(url,port=14820,headers=None,expect=200):
    h=http.client.HTTPConnection('127.0.0.1',port,timeout=8)
    h.request('GET',url,headers=headers or {})
    r=h.getresponse()
    data=r.read()
    if r.status!=expect:raise RuntimeError('unexpected HTTP status '+str(r.status))
    return r.headers,data

def verify():
    db=sqlite3.connect('file:/var/lib/lilyco42-proxy/proxy-studio.db?mode=ro',uri=True)
    uid,token,quota,expiry=db.execute('select id,sub_token,total_bytes,expire_at from users where username=?',(sys.argv[1],)).fetchone()
    portal=json.loads(read('/api/v1/me/'+token)[1])['data']
    parts=portal['subscriptions']
    assert len(parts)==6 and parts[0]['path']=='/sub/'+token
    assert sum(p['total'] for p in parts)==quota==1900*2**30
    assert all(p['expires']==expiry for p in parts)
    assert len(set(p['path'] for p in parts))==6
    assert sum(p['used'] for p in parts)==portal['used_bytes']
    pid=subprocess.check_output(['systemctl','show','-p','MainPID','--value','lilyco42-node-sync'],text=True).strip()
    env=dict(p.split(b'=',1) for p in pathlib.Path('/proc/'+pid+'/environ').read_bytes().split(b'\0') if b'=' in p)
    sync=json.loads(read('/users',int(env[b'NODE_SYNC_PORT']),{'X-Node-Secret':env[b'NODE_SYNC_SECRET'].decode()})[1])
    live={u['username']:u['uuid'] for u in sync['users']}
    names=[]
    for p in parts:
        name,uuid=db.execute('select username,uuid from vpn_lines where id=? and part_id=?',(uid,p['id'])).fetchone()
        names.append(uuid)
        assert live.get(name)==uuid
        h,b=read(p['path']+'?format=clash')
        assert 'total='+str(p['total']) in h.get('subscription-userinfo','') and uuid.encode() in b
        h,b=read(p['path']+'?format=singbox')
        assert uuid.encode() in b and json.loads(b)['outbounds']
        if not p['main']:read('/api/v1/me/'+p['path'][5:],expect=404)
    assert len(set(names))==6
    print('passed: 6 unique IDs, 6 sync entries, 12 downloads, 5 denied portal requests; totals',quota>>30,round(portal['used_bytes']/2**30,3))
if __name__=='__main__':verify()
