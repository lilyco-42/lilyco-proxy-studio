// Private binding only. Public catalog snapshots are never a source of funds.
const active = `u.sub_token=? AND u.enabled=1
  AND NOT (u.username='demo' AND u.email='demo@lilyco.dev')
  AND NOT EXISTS(SELECT 1 FROM account_holds h WHERE h.user_id=u.id)`;
const funds = `SELECT u.id AS user_id, coalesce(e.paid_points,0) AS legacy,
  coalesce(e.bonus_points,0) AS gift, coalesce(p.balance,0) AS balance,
  coalesce(p.paid_balance,0) AS prepaid, coalesce(p.bonus_balance,0) AS bonus,
  coalesce(p.non_withdrawable,0) AS restricted
  FROM users u LEFT JOIN ecosystem_wallets e ON e.user_id=u.id
  LEFT JOIN points_accounts p ON p.user_id=u.id WHERE ${active}`;
const valid = `legacy>=0 AND gift>=0 AND prepaid>=0 AND bonus>=0
  AND balance=prepaid+bonus AND restricted BETWEEN 0 AND balance
  AND legacy+gift+balance<=9007199254740991`;
const fields =
  "order_id,sku,product,tier,duration_days,points_cost,receipt,created_at";
const enc = new TextEncoder();
function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

async function sign(secret, payload) {
  if (typeof secret !== "string" || enc.encode(secret.trim()).length < 16)
    throw Error("Missing receipt key");
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret.trim()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const body = base64url(enc.encode(JSON.stringify(payload)));
  return (
    body +
    "." +
    base64url(await crypto.subtle.sign("HMAC", key, enc.encode(body)))
  );
}

function response(status, data) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
const fail = (status, code, message) =>
  response(status, { ok: false, code, message });
const denied = () => fail(401, "E_UNAUTHORIZED", "请先登录账号");
const bad = () => fail(400, "E_INVALID_REQUEST", "请检查商品和兑换参考号");
const unavailable = () => fail(503, "E_WALLET_UNAVAILABLE", "钱包暂不可用");

async function read(db, token, orders) {
  const [balances, rows] = await db.batch([
    db.prepare(`SELECT *,(${valid}) AS consistent FROM (${funds})`).bind(token),
    db
      .prepare(
        orders
          ? `SELECT ${fields} FROM ecosystem_orders WHERE user_id IN
      (SELECT u.id FROM users u WHERE ${active}) ORDER BY created_at DESC LIMIT 50`
          : `WITH owner AS (SELECT u.id FROM users u WHERE ${active})
       SELECT id,delta,kind,ref_id,note,created_at FROM ecosystem_wallet_ledger WHERE user_id IN owner
       UNION ALL SELECT -id,delta,CASE WHEN reference LIKE 'ecosystem:redeem:%' THEN 'redeem'
         WHEN reference LIKE 'wechat:topup:%' THEN 'wechat' ELSE 'wallet' END,
       coalesce(reference,''),reason,unixepoch(created_at) FROM points_ledger WHERE user_id IN owner
       ORDER BY created_at DESC,id DESC LIMIT 30`,
      )
      .bind(token),
  ]);
  const account = balances.results[0];
  if (!account) return denied();
  if (!account.consistent) return unavailable();
  if (orders) return response(200, { ok: true, orders: rows.results });
  const paid_points = account.legacy + account.prepaid;
  const bonus_points = account.gift + account.bonus;
  return response(200, {
    ok: true,
    paid_points,
    bonus_points,
    total_points: paid_points + bonus_points,
    ledger: rows.results,
  });
}

async function redeem(db, token, sku, key, secret) {
  const owner = await db
    .prepare("SELECT u.id FROM users u WHERE " + active)
    .bind(token)
    .first();
  if (!owner) return denied();
  const id = owner.id;
  const cost = sku.points_cost;
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(cost) || cost <= 0)
    return unavailable();
  const orderId = "ECO-" + crypto.randomUUID().replaceAll("-", "");
  const now = Math.floor(Date.now() / 1000);
  const iso = new Date(now * 1000).toISOString();
  const receipt = await sign(secret, {
    order_id: orderId,
    user_id: id,
    sku: sku.sku,
    product: sku.product,
    tier: sku.tier,
    duration_days: sku.duration_days,
    issued_at: now,
    expires_at: now + 7 * 86400,
  });
  const note = "兑换 " + sku.name + " (" + sku.sku + ")";
  const allowed = sku.accepts_wallet ? 1 : 0;
  const sql = (text, ...params) => db.prepare(text).bind(...params);
  // The conditional insert checks the token and live balances again, inside
  // the same D1 batch as both debits. Retries have a new UUID but the same
  // per-user idempotency key, so their generated UUID cannot authorize a debit.
  const batch = await db.batch([
    sql(
      `INSERT INTO ecosystem_orders(order_id,user_id,sku,product,tier,duration_days,points_cost,idempotency_key,receipt,created_at)
      SELECT ?,user_id,?,?,?,?,?,?,?,? FROM (${funds})
      WHERE user_id=? AND ${valid} AND legacy+prepaid*?>=?
      ON CONFLICT(user_id,idempotency_key) DO NOTHING`,
      orderId,
      sku.sku,
      sku.product,
      sku.tier,
      sku.duration_days,
      cost,
      key,
      receipt,
      now,
      token,
      id,
      allowed,
      cost,
    ),
    sql(
      `INSERT INTO ecosystem_wallet_ledger(user_id,delta,kind,ref_id,note,created_at)
      SELECT user_id,-min(paid_points,points_cost),'redeem',order_id,?,created_at
      FROM ecosystem_orders JOIN ecosystem_wallets USING(user_id) WHERE order_id=? AND paid_points>0`,
      note,
      orderId,
    ),
    sql(
      `INSERT INTO points_ledger(user_id,delta,balance_after,reason,reference,created_at,meta)
      SELECT user_id,-spent,balance-spent,?,'ecosystem:redeem:'||order_id,?,
        json_object('explicit_paid',json('true'),'paid_delta',-spent,'bonus_delta',0,
          'non_withdrawable_delta',-min(non_withdrawable,spent),'order_no',order_id)
      FROM (SELECT o.user_id,o.order_id,p.balance,p.non_withdrawable,
        o.points_cost-coalesce(e.paid_points,0) AS spent FROM ecosystem_orders o
        JOIN points_accounts p USING(user_id) LEFT JOIN ecosystem_wallets e USING(user_id)
        WHERE o.order_id=?) WHERE spent>0`,
      note,
      iso,
      orderId,
    ),
    sql(
      `UPDATE ecosystem_wallets SET paid_points=paid_points+l.delta, updated_at=?
      FROM ecosystem_wallet_ledger l WHERE l.ref_id=? AND l.kind='redeem'
      AND l.user_id=ecosystem_wallets.user_id AND l.user_id=?`,
      now,
      orderId,
      id,
    ),
    sql(
      `UPDATE points_accounts SET balance=balance+l.delta,paid_balance=paid_balance+l.delta,
      non_withdrawable=max(0,non_withdrawable+l.delta),updated_at=?
      FROM points_ledger l WHERE l.reference=? AND l.user_id=points_accounts.user_id AND l.user_id=?`,
      iso,
      "ecosystem:redeem:" + orderId,
      id,
    ),
    sql(
      `SELECT ${fields} FROM ecosystem_orders WHERE user_id=? AND idempotency_key=?`,
      id,
      key,
    ),
    sql(
      `SELECT *,(${valid}) AS consistent FROM (${funds}) WHERE user_id=?`,
      token,
      id,
    ),
  ]);
  const account = batch[6].results[0];
  if (!account) return denied();
  if (!account.consistent) return unavailable();
  const order = batch[5].results[0];
  const available = account.legacy + allowed * account.prepaid;
  if (!order)
    return response(402, {
      ok: false,
      code: "E_INSUFFICIENT_POINTS",
      required: cost,
      available,
      message:
        "实付积分不足：需要 " + cost + " 积分，当前可用 " + available + " 积分",
    });
  if (order.sku !== sku.sku) return bad();
  return response(200, {
    ok: true,
    order,
    remaining_paid_points: account.legacy + account.prepaid,
    fulfill_redirect_url: sku.fulfill_url + "?receipt=" + order.receipt,
  });
}

export async function membership(request, env, catalog) {
  const path = new URL(request.url).pathname;
  const token = /^(?:Bearer|bearer) (.+)$/
    .exec(request.headers.get("Authorization") || "")?.[1]
    .trim();
  if (!token) return denied();
  try {
    if (
      request.method === "GET" &&
      ["/api/v1/ecosystem/wallet", "/api/v1/ecosystem/orders"].includes(path)
    )
      return await read(env.PRIVATE, token, path.endsWith("/orders"));
    if (request.method !== "POST" || path !== "/api/v1/ecosystem/redeem")
      return fail(404, "E_NOT_FOUND", "接口不存在");
    if (
      request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
    )
      return bad();
    const input = await request.json().catch(() => null);
    if (
      typeof input?.sku !== "string" ||
      typeof input.idempotency_key !== "string" ||
      Object.keys(input).some((k) => !["sku", "idempotency_key"].includes(k))
    )
      return bad();
    const key = input.idempotency_key.trim();
    if (!key || enc.encode(key).length > 80) return bad();
    const sku = catalog.skus.find((s) => s.sku === input.sku.trim());
    if (!sku) return fail(404, "E_NOT_FOUND", "商品不存在");
    return await redeem(
      env.PRIVATE,
      token,
      sku,
      key,
      env.LILYCO_RECEIPT_SECRET,
    );
  } catch {
    return unavailable();
  }
}
