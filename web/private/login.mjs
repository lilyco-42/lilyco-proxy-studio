import { scryptSync, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { establish } from "./account.mjs";

function fail(status, code, message) {
  return Response.json(
    { ok: false, code, message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}
const invalid = () =>
  fail(401, "E_PASSWORD", "账号或密码错误，请重试或使用邮箱验证码。");
const limit = () => fail(429, "E_PASSWORD_RATE", "尝试次数过多，请稍后再试。");

function verify(password, stored) {
  const parts = /^scrypt\$([^$]+)\$([0-9a-f]{128})$/.exec(stored ?? "");
  const derived = scryptSync(password, parts?.[1] ?? "0".repeat(32), 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  const expected = parts ? Buffer.from(parts[2], "hex") : Buffer.alloc(64);
  return timingSafeEqual(derived, expected) && Boolean(parts);
}

export async function login(request, db, policy, limits) {
  try {
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== policy.origin) return invalid();
    if (
      request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
    )
      return invalid();
    const body = await request.json().catch(() => null);
    if (
      typeof body?.account !== "string" ||
      typeof body.password !== "string" ||
      Object.keys(body).length !== 2
    )
      return invalid();
    const account = body.account
      .trim()
      .replace(/[A-Z]/g, (c) => c.toLowerCase());
    const password = body.password;
    if (
      !account ||
      !password ||
      Buffer.byteLength(account) > 254 ||
      Buffer.byteLength(password) > 1024
    )
      return invalid();
    const now = Math.floor(Date.now() / 1000);
    const ipKey =
      "pw-ip:" + (request.headers.get("CF-Connecting-IP") || "unknown");
    const accountKey = "pw-account:" + account;
    // Reserve both attempts in one write before starting scrypt so parallel
    // attempts cannot all pass a read-only pre-check.
    const [, reserved] = await db.batch([
      db
        .prepare("DELETE FROM auth_failures WHERE at<?")
        .bind(now - limits.failure_window_seconds),
      db
        .prepare(
          `INSERT INTO auth_failures(bucket,at)
     SELECT column1,? FROM (VALUES (?),(?))
     WHERE (SELECT count(*) FROM auth_failures WHERE bucket=?)<?
       AND (SELECT count(*) FROM auth_failures WHERE bucket=?)<?
     RETURNING rowid AS reservation,bucket`,
        )
        .bind(
          now,
          ipKey,
          accountKey,
          ipKey,
          limits.ip_failures,
          accountKey,
          limits.account_failures,
        ),
    ]);
    if (reserved.results.length !== 2) return limit();
    const column = account.includes("@") ? "email" : "username";
    const { results } = await db
      .prepare(
        `SELECT c.id,c.username,c.password_hash,c.user_id,u.sub_token,u.enabled
 FROM account_credentials c LEFT JOIN users u ON c.user_id=u.id WHERE c.${column}=? LIMIT 2`,
      )
      .bind(account)
      .all();
    const cred = results.length === 1 ? results[0] : null;
    if (!verify(password, cred?.password_hash)) return invalid();
    // Unlinked legacy credentials require an explicit migration/link decision.
    if (!cred.user_id || !cred.sub_token)
      return fail(
        409,
        "E_ACCOUNT_SHARED",
        "账号尚未关联，请使用邮箱验证码登录。",
      );
    if (!cred.enabled) return invalid();
    const cookie = await establish(db, request, cred.user_id, policy, cred);
    if (!cookie) return invalid();
    const ip = reserved.results.find((r) => r.bucket === ipKey);
    await db
      .prepare(
        "DELETE FROM auth_failures WHERE bucket=? OR (bucket=? AND rowid=? AND at=?)",
      )
      .bind(accountKey, ipKey, ip.reservation, now)
      .run();
    return Response.json(
      { ok: true, data: { sub_token: cred.sub_token, login: cred.username } },
      {
        headers: { "Cache-Control": "private, no-store", "Set-Cookie": cookie },
      },
    );
  } catch {
    return fail(503, "E_ACCOUNT_UNAVAILABLE", "账户服务暂不可用，请稍后再试。");
  }
}
