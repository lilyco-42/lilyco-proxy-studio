import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { parse } from "smol-toml";
import { fixture } from "./fixture.mjs";
import { membership } from "./membership.mjs";

test("D1 membership: transactional redemption, replay and balance reconciliation", async (t) => {
  const db = await fixture(t);
  const env = {
    PRIVATE: db,
    LILYCO_RECEIPT_SECRET: randomBytes(32).toString("hex"),
  };
  const catalog = parse(
    readFileSync(
      new URL("../../config/ecosystem-skus.toml", import.meta.url),
      "utf8",
    ),
  );
  const call = (path, body, token = "sample") =>
    membership(
      new Request("https://lilyco42.top/api/v1/ecosystem/" + path, {
        headers: {
          authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      }),
      env,
      catalog,
    );
  const redeem = (key, sku = "moji_plus") =>
    call("redeem", { sku, idempotency_key: key });
  const wallet = async () => (await call("wallet")).json();
  const balances = async () =>
    db
      .prepare(
        "SELECT balance,paid_balance,bonus_balance,non_withdrawable FROM points_accounts",
      )
      .first();
  assert.equal((await call("wallet", undefined, "invalid")).status, 401);
  await db.exec("INSERT INTO ecosystem_wallets VALUES(1,10,3,1)");
  await db.exec("INSERT INTO points_accounts VALUES(1,250,200,50,200,'')");
  assert.equal((await wallet()).total_points, 263);
  // cutout_pro now has accepts_wallet=true (commit 661e1e2); verify insufficient paid funds (499 > 210)
  // AND verify a legacy-only (accepts_wallet=false) SKU still rejects shared prepaid points with 402.
  assert.equal((await redeem("too_expensive", "moji_pro")).status, 402);
  const legacyCatalog = {
    skus: [
      ...catalog.skus,
      { ...catalog.skus.find((s) => s.sku === "cutout_pro"), sku: "legacy_only_pro", accepts_wallet: false },
    ],
  };
  const legacyRes = await membership(
    new Request("https://lilyco42.top/api/v1/ecosystem/redeem", {
      headers: { authorization: "Bearer sample", "Content-Type": "application/json" },
      method: "POST",
      body: JSON.stringify({ sku: "legacy_only_pro", idempotency_key: "legacy" }),
    }),
    env,
    legacyCatalog,
  );
  assert.equal(legacyRes.status, 402);
  assert.equal((await redeem("")).status, 400);
  await db.exec(
    "CREATE TRIGGER stop_write BEFORE INSERT ON points_ledger BEGIN SELECT RAISE(ABORT,'offline'); END;",
  );
  assert.equal((await redeem("retry")).status, 503);
  assert.equal((await wallet()).paid_points, 210);
  assert.equal((await wallet()).ledger.length, 0);
  assert.deepEqual((await (await call("orders")).json()).orders, []);
  await db.exec("DROP TRIGGER stop_write");
  const replies = await Promise.all(
    Array.from({ length: 10 }, () => redeem("retry")),
  );
  assert.deepEqual(
    replies.map((r) => r.status),
    Array(10).fill(200),
  );
  const results = await Promise.all(replies.map((r) => r.json()));
  const { order, remaining_paid_points } = results[0];
  assert.equal(remaining_paid_points, 11);
  assert.equal(new Set(results.map((x) => x.order.receipt)).size, 1);
  const [body, sig] = order.receipt.split(".");
  assert.equal(
    createHmac("sha256", env.LILYCO_RECEIPT_SECRET)
      .update(body)
      .digest("base64url"),
    sig,
  );
  const payload = JSON.parse(Buffer.from(body, "base64url"));
  assert.equal(payload.user_id, 1);
  assert.equal(payload.order_id, order.order_id);
  assert.equal(payload.expires_at - payload.issued_at, 604800);
  assert.equal((await redeem("retry", "moji_go")).status, 400);
  assert.equal((await redeem("other")).status, 402);
  assert.deepEqual(await balances(), {
    balance: 61,
    paid_balance: 11,
    bonus_balance: 50,
    non_withdrawable: 11,
  });
  assert.deepEqual((await (await call("orders")).json()).orders, [order]);
  const final = await wallet();
  assert.equal(final.bonus_points, 53);
  assert.equal(final.paid_points, 11);
  assert.equal(final.ledger.length, 2);
  assert.equal(
    final.ledger.reduce((sum, x) => sum + x.delta, 0),
    -199,
  );
  await db.exec("INSERT INTO account_holds VALUES(1)");
  assert.equal((await redeem("retry")).status, 401);
  await db.exec("DELETE FROM account_holds");
  await db.exec("UPDATE points_accounts SET balance=999");
  assert.equal((await redeem("inconsistent")).status, 503);
  await db.exec("UPDATE points_accounts SET balance=150,paid_balance=100");
  const race = await Promise.all(["x", "y"].map((k) => redeem(k, "moji_go")));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 402]);
  assert.equal((await balances()).paid_balance, 1);
});
