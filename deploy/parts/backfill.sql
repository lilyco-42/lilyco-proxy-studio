-- Only reconcile complete ledgers. Start with the largest order so old
-- credentials retain usable capacity. Allocate historical bytes exactly once.
CREATE TEMP TABLE ranked AS
WITH ranked AS (
 SELECT o.*,traffic_gb*1073741824 AS quota,
 row_number() OVER w AS n, sum(traffic_gb*1073741824) OVER w AS through,
 sum(traffic_gb*1073741824) OVER (PARTITION BY user_id) AS full_quota,
 count(*) OVER (PARTITION BY user_id) AS cnt
 FROM orders o WHERE status='paid' AND traffic_gb>0
 WINDOW w AS (PARTITION BY user_id ORDER BY traffic_gb DESC,id)
)
SELECT r.*,a.expire_at,a.upload_bytes,a.download_bytes FROM ranked r JOIN users a ON a.id=r.user_id
WHERE cnt>1 AND full_quota=a.total_bytes AND NOT EXISTS(SELECT 1 FROM vpn_parts WHERE owner=a.id);
INSERT INTO vpn_parts(owner,order_id,plan,expires)
 SELECT user_id,id,plan_name,expire_at FROM ranked WHERE n=1;
INSERT INTO vpn_parts(owner,order_id,plan,expires,token,node_name,node_uuid,quota,up,down)
 SELECT user_id,id,plan_name,expire_at,'part_'||lower(hex(randomblob(20))),
 'vpn-'||lower(hex(randomblob(12))),
 lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)
 ||'-8'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))),quota,
 max(0,min(quota,upload_bytes-through+quota)),
 max(0,min(through,upload_bytes+download_bytes)-max(through-quota,upload_bytes))
 FROM ranked WHERE n>1 ORDER BY user_id,n;
DROP TABLE ranked;
