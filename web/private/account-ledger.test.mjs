import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fixture } from "./fixture.mjs";
import { parse } from "smol-toml";
import {
  issueSession,
  identity,
  revoke,
  authorize,
  exchange,
  digest,
} from "./account-ledger.mjs";
const policy = parse(
  readFileSync(
    new URL("../../config/resource-account.toml", import.meta.url),
    "utf8",
  ),
);
test("private D1: rotation, expiry, disable, single-use PKCE and cascading logout", async (t) => {
  const db = await fixture(t);
  const now = 100;
  const initial = await issueSession(db, 1, null, now, policy);
  const user = await identity(db, initial, now);
  assert.ok(user.id);
  const session = await issueSession(db, 1, initial, now, policy);
  assert.equal(await identity(db, initial, now), null);
  assert.deepEqual(await identity(db, session, now), user);
  assert.equal(await identity(db, session, now + policy.session_seconds), null);
  const verifier = "a".repeat(43);
  const challenge = Buffer.from(await digest(verifier)).toString("base64url");
  const issue = (client) =>
    authorize(db, session, client, challenge, now, policy);
  const take = (code, client = "moji", time = now) =>
    exchange(db, code, client, verifier, time, policy);
  const code = await issue("moji");
  assert.equal(await take(code, "music"), null);
  assert.equal(
    await exchange(db, code, "moji", "b".repeat(43), now, policy),
    null,
  );
  const results = await Promise.all(
    Array.from({ length: 12 }, () => take(code)),
  );
  assert.deepEqual(results.filter(Boolean), [user]);
  assert.deepEqual(await take(await issue("issuer"), "issuer"), {
    ...user,
    owner_id: 1,
  });
  assert.equal(
    await take(await issue("moji"), "moji", now + policy.code_seconds),
    null,
  );
  const other = await issue("cutout");
  await db.prepare("UPDATE users SET enabled=0").run();
  assert.equal(await identity(db, session, now), null);
  assert.equal(await take(other, "cutout"), null);
  assert.equal(await issueSession(db, 1, null, now, policy), null);
  await db.prepare("UPDATE users SET enabled=1").run();
  await revoke(db, session);
  assert.equal(await identity(db, session, now), null);
  assert.equal(await take(other, "cutout"), null);
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM resource_codes").first()).n,
    0,
  );
});
