"""Run next to subscriptions.sql & backfill.sql. Default mode uses an in-memory clone."""
from pathlib import Path
import sqlite3, sys, time, os
root = Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve()
apply=sys.argv[2:]==['--apply']
os.umask(0o077)
ro=sqlite3.connect(source.as_uri()+'?mode=ro',uri=True)
if apply:
    backup=root/'before.db'
    if backup.exists(): raise RuntimeError('backup already exists')
    with sqlite3.connect(backup) as dest:
        ro.backup(dest)
    dest.close()
    db=sqlite3.connect(source,timeout=15)
else:
    db=sqlite3.connect(':memory:')
    ro.backup(db)
ro.close()
db.execute('PRAGMA foreign_keys=ON')
def check(cond,reason):
    if not cond:raise RuntimeError(reason)
def rows(q):
    return db.execute(q).fetchall()
sql=(root/'subscriptions.sql').read_text()+(root/'backfill.sql').read_text()
try:
    db.executescript('BEGIN IMMEDIATE; CREATE TEMP TABLE original AS SELECT * FROM users;'+sql)
    check(not rows('select * from original except select * from users'),'account mutation')
    check(not rows('select * from users except select * from original'),'extra accounts')
    check(not rows('''select a.id from users a left join vpn_lines l on l.id=a.id group by a.id
     having sum(l.main)<>1 or sum(l.total_bytes)<>a.total_bytes or sum(l.upload_bytes)<>a.upload_bytes or sum(l.download_bytes)<>a.download_bytes'''),'accounting mismatch')
    for col in ['username','uuid','sub_token']:
        check(not rows(f'select count(*) from vpn_lines group by {col} having count(*)>1'),'duplicate '+col)
    check(rows('pragma quick_check')==[('ok',)],'integrity')
    print('accounts',rows('select count(*) from users'), 'split owners',rows('select count(distinct owner) from vpn_parts'))
    print('lines',rows('select plan_name,main,total_bytes>>30,round((upload_bytes+download_bytes)/1073741824.,3),date(expire_at,"unixepoch","+8 hours") from vpn_lines where part_id>0 order by part_id limit 10'))
    if apply:db.commit()
    else:db.rollback()
finally:db.close()
