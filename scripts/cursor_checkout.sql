-- sqlite3 -readonly WALLET_DB < scripts/cursor_checkout.sql
-- Production top-up orders by creation day (UTC+8), not visitor conversion or net income.
-- Source is client-supplied for attribution only. Count only matching wallet records.
WITH intents AS (
    SELECT 'wechat' AS channel, order_no, user_id, amount_fen, reference
    FROM wechat_intents WHERE environment = 'production' AND reference GLOB 'cur_wx_*'
    UNION ALL
    SELECT 'alipay', order_no, user_id, amount_fen, reference
    FROM alipay_intents WHERE environment = 'production' AND reference GLOB 'cur_ap_*'
), orders AS (
    SELECT date(w.created_at, '+8 hours') AS day_cn, i.channel,
        CASE
            WHEN substr(i.reference, 8) GLOB 'hok_*' THEN 'hok'
            WHEN substr(i.reference, 8) GLOB 'ai_*' THEN 'ai'
            WHEN substr(i.reference, 8) GLOB 'bundle_*' THEN 'bundle'
            WHEN substr(i.reference, 8) GLOB 'market_*' THEN 'market'
            ELSE 'legacy'
        END AS source,
        i.amount_fen, w.status
    FROM intents i JOIN wallet_orders w USING (order_no, user_id)
    WHERE w.product = 'points_topup' AND w.payment_method = i.channel
      AND round(w.amount_cny * 100) = i.amount_fen
)
SELECT day_cn, source, channel, count(*) AS created_orders,
       sum(status = 'paid') AS paid_orders,
       round(100.0 * avg(status = 'paid'), 2) AS paid_pct,
       sum(CASE WHEN status = 'paid' THEN amount_fen ELSE 0 END) / 100.0 AS paid_cny
FROM orders GROUP BY day_cn, source, channel ORDER BY day_cn DESC, source, channel;
