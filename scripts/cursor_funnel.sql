-- Offline SQLite report. Populate TEMP cursor_events(visit TEXT, seq INTEGER,
-- stage TEXT, ref TEXT) in the same connection. A visit is local to a test
-- session, not an account. paid_visit_pct uses all store visits as denominator.
-- At each step take the earliest event AFTER the preceding valid step.
WITH events AS (
    SELECT visit, seq, stage, ref
    FROM temp.cursor_events
    WHERE length(trim(visit)) > 0 AND typeof(seq) = 'integer'
), stores AS (
    SELECT visit, min(seq) AS seq FROM events WHERE stage = 'store' GROUP BY visit
), previews AS (
    SELECT visit, min(e.seq) AS seq FROM stores s JOIN events e USING (visit)
    WHERE e.stage = 'preview' AND e.seq > s.seq GROUP BY visit
), unlocks AS (
    SELECT visit, min(e.seq) AS seq FROM previews p JOIN events e USING (visit)
    WHERE e.stage = 'unlock' AND e.seq > p.seq GROUP BY visit
), topups AS (
    SELECT visit, min(e.seq) AS seq FROM unlocks u JOIN events e USING (visit)
    WHERE e.stage = 'topup' AND e.seq > u.seq GROUP BY visit
), intent_events AS (
    SELECT visit, seq, ref FROM events
    WHERE stage = 'intent'
      AND substr(ref, 1, 14) IN ('cur_wx_market_', 'cur_ap_market_')
      AND substr(ref, 15) GLOB '????????-????-????-????-????????????'
      AND length(replace(substr(ref, 15), '-', '')) = 32
      AND replace(substr(ref, 15), '-', '') NOT GLOB '*[^A-Fa-f0-9]*'
), attempts AS (
    SELECT DISTINCT e.visit, e.ref FROM topups t JOIN intent_events e USING (visit)
    WHERE e.seq > t.seq
), unique_refs AS (
    -- Exclude ambiguous attribution even if a second visit skipped earlier steps.
    SELECT ref FROM intent_events GROUP BY ref HAVING count(DISTINCT visit) = 1
), payment_intents AS (
    SELECT 'wechat' AS channel, order_no, user_id, amount_fen, reference AS ref
    FROM wechat_intents WHERE environment = 'production' AND reference GLOB 'cur_wx_market_*'
    UNION ALL
    SELECT 'alipay', order_no, user_id, amount_fen, reference AS ref
    FROM alipay_intents WHERE environment = 'production' AND reference GLOB 'cur_ap_market_*'
), unambiguous AS (
    -- Wallet references are unique per user, not globally. Never guess an owner.
    SELECT ref FROM payment_intents GROUP BY ref HAVING count(*) = 1
), paid AS (
    SELECT a.visit, i.amount_fen
    FROM attempts a JOIN unique_refs USING (ref) JOIN unambiguous USING (ref)
    JOIN payment_intents i USING (ref)
    JOIN wallet_orders w USING (order_no, user_id)
    WHERE w.status = 'paid' AND w.product = 'points_topup' AND w.payment_method = i.channel
      AND round(w.amount_cny * 100) = i.amount_fen
), totals AS (
    SELECT (SELECT count(*) FROM stores) AS store_visits,
           (SELECT count(*) FROM previews) AS preview_visits,
           (SELECT count(*) FROM unlocks) AS unlock_visits,
           (SELECT count(*) FROM topups) AS topup_visits,
           (SELECT count(DISTINCT visit) FROM attempts) AS intent_visits,
           count(DISTINCT visit) AS paid_visits,
           coalesce(sum(amount_fen), 0) / 100.0 AS paid_cny
    FROM paid
)
SELECT store_visits, preview_visits, unlock_visits, topup_visits, intent_visits, paid_visits,
       round(100.0 * paid_visits / nullif(store_visits, 0), 2) AS paid_visit_pct, paid_cny
FROM totals;
