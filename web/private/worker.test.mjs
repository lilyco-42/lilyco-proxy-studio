import { test } from "node:test";
import assert from "node:assert/strict";
import { service } from "./fixture.mjs";
import { establish } from "./account.mjs";
import { createHash, randomBytes } from "node:crypto";
import policy from "./generated/account.json" with { type: "json" };
test("workerd HTTP: identity, client isolation, revocation and no-store", async (t) => {
  const { db, fetch } = await service(t);
  const origin = policy.origin;
  const request = new Request(origin + "/account/", { headers: { origin } });
  const header = await establish(db, request, 1, policy);
  assert.match(header, /; Secure; HttpOnly; SameSite=Lax$/);
  const cookie = header.split(";")[0];
  const api = origin + "/api/v1/account/";
  const status = (value) =>
    fetch(api + "session", { headers: { cookie: value } });
  assert.equal((await status(cookie + "; " + cookie)).status, 401);
  const session = await status(cookie);
  assert.equal(session.status, 200);
  assert.equal(session.headers.get("cache-control"), "private, no-store");
  const identity = await session.json();
  assert.deepEqual(Object.keys(identity), ["id"]);
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(32).toString("base64url");
  const auth = async (client_id, extra = "", value = cookie) =>
    fetch(
      api +
        "authorize?" +
        new URLSearchParams({ client_id, code_challenge: challenge, state }) +
        extra,
      { headers: { cookie: value }, redirect: "manual" },
    );
  assert.equal((await auth("moji", "&client_id=music")).status, 400);
  assert.equal((await auth("unknown")).status, 400);
  assert.equal(
    new URL((await auth("moji", "", "")).headers.get("Location")).pathname,
    "/account/",
  );
  const exchange = (code, client_id) =>
    fetch(api + "token", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_id, code, code_verifier: verifier }),
    });
  for (const [client, url] of Object.entries(policy.callbacks)) {
    const redirect = await auth(client);
    assert.equal(redirect.status, 303);
    const next = new URL(redirect.headers.get("Location"));
    assert.equal(next.origin + next.pathname, url);
    assert.equal(next.searchParams.get("state"), state);
    const code = next.searchParams.get("code");
    const result = await exchange(code, client);
    assert.equal(result.status, 200);
    assert.deepEqual(
      await result.json(),
      client === "issuer" ? { ...identity, owner_id: 1 } : identity,
    );
    assert.equal((await exchange(code, client)).status, 401);
  }
  const logout = (origin) =>
    fetch(api + "logout", { method: "POST", headers: { cookie, origin } });
  assert.equal((await logout("https://invalid.example")).status, 400);
  assert.equal((await status(cookie)).status, 200);
  const done = await logout(origin);
  assert.equal(done.status, 204);
  assert.match(done.headers.get("Set-Cookie"), /Max-Age=0/);
  assert.equal((await status(cookie)).status, 401);
  const wallet = origin + "/api/v1/ecosystem/";
  assert.equal(
    (await fetch(wallet + "wallet", { headers: { cookie } })).status,
    401,
  );
  await db.exec("INSERT INTO ecosystem_wallets VALUES(1,120,0,1)");
  const headers = {
    authorization: "Bearer sample",
    "content-type": "application/json",
  };
  const pay = () =>
    fetch(wallet + "redeem", {
      method: "POST",
      headers,
      body: JSON.stringify({ sku: "moji_go", idempotency_key: "http-example" }),
    });
  const responses = await Promise.all(Array.from({ length: 12 }, pay));
  const receipts = new Set();
  for (const response of responses) {
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.remaining_paid_points, 21);
    receipts.add(result.order.receipt);
  }
  assert.equal(receipts.size, 1);
  assert.equal(
    (await (await fetch(wallet + "orders", { headers })).json()).orders.length,
    1,
  );
  assert.equal(
    (await (await fetch(wallet + "wallet", { headers })).json()).paid_points,
    21,
  );
});

test("workerd password: scrypt parity, origin, rotation, concurrent rate limit", async (t) => {
  const { scryptSync } = await import("node:crypto");
  const { db, fetch } = await service(t);
  const password = randomBytes(20).toString("hex");
  const salt = randomBytes(16).toString("hex");
  const encoded =
    "scrypt$" +
    salt +
    "$" +
    scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  await db
    .prepare(
      "INSERT INTO account_credentials(username,email,user_id,password_hash,created_at,updated_at) VALUES('buyer','buyer@example.test',1,?,1,1)",
    )
    .bind(encoded)
    .run();
  const auth = (value, account = "buyer", headers = {}) =>
    fetch(policy.origin + "/api/v1/auth/password/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: policy.origin,
        ...headers,
      },
      body: JSON.stringify({ account, password: value }),
    });
  assert.equal(
    (await auth(password, "buyer", { Origin: "https://example.invalid" }))
      .status,
    401,
  );
  assert.equal((await auth("wrong")).status, 401);
  const first = await auth(password, "BUYER@EXAMPLE.TEST");
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), {
    ok: true,
    data: { login: "buyer", sub_token: "sample" },
  });
  const cookie = first.headers.get("Set-Cookie").split(";")[0];
  const session = () =>
    fetch(policy.origin + "/api/v1/account/session", { headers: { cookie } });
  assert.equal((await session()).status, 200);
  const second = await auth(password, "buyer", { cookie });
  assert.equal(second.status, 200);
  assert.equal((await session()).status, 401);
  const attempts = await Promise.all(
    Array.from({ length: 10 }, () => auth("wrong")),
  );
  assert.equal(attempts.filter((r) => r.status === 401).length, 8);
  assert.equal(attempts.filter((r) => r.status === 429).length, 2);
  assert.equal((await auth(password)).status, 429);
  await db.exec("DELETE FROM auth_failures");
  await db.exec("UPDATE users SET enabled=0");
  assert.equal((await auth(password)).status, 401);
});
