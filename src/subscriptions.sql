-- The account keeps its existing credentials and aggregate counters. The
-- primary link owns the residual, including non-order grants and gifts.
CREATE TABLE IF NOT EXISTS vpn_parts(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 order_id INTEGER UNIQUE,
 plan TEXT NOT NULL, label TEXT NOT NULL DEFAULT '',
 paused INTEGER NOT NULL DEFAULT 0,
 token TEXT UNIQUE, node_name TEXT UNIQUE, node_uuid TEXT UNIQUE,
 quota INTEGER NOT NULL DEFAULT 0, up INTEGER NOT NULL DEFAULT 0, down INTEGER NOT NULL DEFAULT 0,
 expires INTEGER NOT NULL,
 CHECK ((token IS NULL AND node_name IS NULL AND node_uuid IS NULL) OR
        (token IS NOT NULL AND node_name IS NOT NULL AND node_uuid IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS vpn_main ON vpn_parts(owner) WHERE token IS NULL;
CREATE INDEX IF NOT EXISTS vpn_owner ON vpn_parts(owner);
CREATE TABLE IF NOT EXISTS vpn_pending(order_id INTEGER PRIMARY KEY, owner INTEGER UNIQUE, prior INTEGER);
-- Both wallet settlement and pending-order confirmation mark the order paid
-- before adding the matching byte grant in the same SQLite transaction.
CREATE TRIGGER IF NOT EXISTS vpn_paid_insert AFTER INSERT ON orders
WHEN NEW.status='paid' AND NEW.traffic_gb>0 AND NEW.duration_days>0
BEGIN
 INSERT OR REPLACE INTO vpn_pending SELECT NEW.id,id,total_bytes FROM users WHERE id=NEW.user_id;
END;
CREATE TRIGGER IF NOT EXISTS vpn_paid_update AFTER UPDATE OF status ON orders
WHEN OLD.status='pending' AND NEW.status='paid' AND NEW.traffic_gb>0 AND NEW.duration_days>0
BEGIN
 INSERT OR REPLACE INTO vpn_pending SELECT NEW.id,id,total_bytes FROM users WHERE id=NEW.user_id;
END;
CREATE TRIGGER IF NOT EXISTS vpn_first_grant AFTER UPDATE OF total_bytes ON users
WHEN OLD.total_bytes=0 AND NEW.total_bytes>0
BEGIN
 DELETE FROM vpn_pending WHERE owner=NEW.id;
END;
CREATE VIEW IF NOT EXISTS vpn_new_keys AS SELECT
 'part_'||lower(hex(randomblob(20))) token,
 'vpn-'||lower(hex(randomblob(12))) node_name,
 lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)
 ||'-8'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))) node_uuid;
CREATE TRIGGER IF NOT EXISTS vpn_grant AFTER UPDATE OF total_bytes ON users
WHEN OLD.total_bytes>0 AND NEW.total_bytes>OLD.total_bytes AND EXISTS(
 SELECT 1 FROM vpn_pending p JOIN orders o ON o.id=p.order_id
 WHERE p.owner=NEW.id AND p.prior=OLD.total_bytes AND o.status='paid'
 AND o.traffic_gb*1073741824=NEW.total_bytes-OLD.total_bytes)
BEGIN
 INSERT INTO vpn_parts(owner,order_id,plan,expires)
 SELECT NEW.id,
 (SELECT id FROM orders WHERE user_id=NEW.id AND status='paid' AND id<>p.order_id ORDER BY id LIMIT 1),
 OLD.plan_name,
 OLD.expire_at
 FROM vpn_pending p WHERE p.owner=NEW.id AND NOT EXISTS(SELECT 1 FROM vpn_parts WHERE owner=NEW.id);
 INSERT INTO vpn_parts(owner,order_id,plan,expires,token,node_name,node_uuid,quota)
 SELECT NEW.id,o.id,o.plan_name,unixepoch()+86400*o.duration_days,k.token,k.node_name,k.node_uuid,
 NEW.total_bytes-OLD.total_bytes
 FROM vpn_pending p JOIN orders o ON o.id=p.order_id CROSS JOIN vpn_new_keys k
 WHERE p.owner=NEW.id AND NOT EXISTS(SELECT 1 FROM vpn_parts WHERE order_id=o.id);
 UPDATE users SET expire_at=(SELECT max(expires) FROM vpn_parts WHERE owner=NEW.id),
 enabled=CASE WHEN OLD.total_bytes>0 AND OLD.upload_bytes+OLD.download_bytes>=OLD.total_bytes
 AND NOT EXISTS(SELECT 1 FROM account_holds WHERE user_id=NEW.id) THEN 1 ELSE NEW.enabled END
 WHERE id=NEW.id;
 DELETE FROM vpn_pending WHERE owner=NEW.id;
END;
CREATE VIEW IF NOT EXISTS vpn_lines AS
WITH sums AS (
 SELECT owner,sum(quota) q,sum(up) u,sum(down) d FROM vpn_parts GROUP BY owner
)
SELECT a.id,a.username,a.email,a.uuid,a.sub_token,coalesce(p.plan,a.plan_name) plan_name,
 max(0,a.upload_bytes-coalesce(s.u,0)) upload_bytes,max(0,a.download_bytes-coalesce(s.d,0)) download_bytes,
 max(0,a.total_bytes-coalesce(s.q,0)) total_bytes,min(a.expire_at,coalesce(p.expires,a.expire_at)) expire_at,
 a.enabled AND NOT coalesce(p.paused,0) AS enabled,a.created_at,coalesce(p.id,0) part_id,
 coalesce(p.label,'') label,coalesce(p.paused,0) paused,1 main,p.order_id
FROM users a LEFT JOIN sums s ON s.owner=a.id LEFT JOIN vpn_parts p ON p.owner=a.id AND p.token IS NULL
UNION ALL
SELECT a.id,p.node_name,a.email,p.node_uuid,p.token,p.plan,p.up,p.down,p.quota,min(p.expires,a.expire_at),
 a.enabled AND NOT p.paused AND a.total_bytes>=s.q AND a.upload_bytes+a.download_bytes<a.total_bytes,
 a.created_at,p.id,p.label,p.paused,0,p.order_id
FROM vpn_parts p JOIN users a ON a.id=p.owner JOIN sums s ON s.owner=p.owner WHERE p.token IS NOT NULL;
