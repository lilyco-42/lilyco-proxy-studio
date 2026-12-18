import { createHmac, randomInt } from "node:crypto";
import { establish } from "./account.mjs";

const action = "email_account";
function result(status, body, headers = {}) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      ...headers,
    },
  });
}
const fail = (status, code, message) =>
  result(status, { ok: false, code, message });
const limited = () =>
  fail(429, "E_EMAIL_RATE", "验证码请求过于频繁，请稍后再试。");
const denied = () => fail(401, "E_EMAIL_CODE", "验证码无效或已过期。");
const check = () => fail(403, "E_HUMAN_CHECK", "人机验证未通过，请重新验证。");
const unavailable = () =>
  fail(503, "E_EMAIL_UNAVAILABLE", "验证码服务暂不可用。");
const rand = () => crypto.randomUUID().replaceAll("-", "");
function address(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim();
  const [local, domain, ...rest] = email.split("@");
  if (
    !domain ||
    rest.length ||
    email.length > 254 ||
    local.length > 64 ||
    !local ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) ||
    !domain.includes(".") ||
    domain
      .split(".")
      .some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  )
    return null;
  return email.toLowerCase();
}
function mac(pepper, id, code) {
  return Uint8Array.from(
    createHmac("sha256", pepper).update(id).update(code).digest(),
  ).buffer;
}
async function reserve(db, limits, email, ip, assisted, id, digest, now) {
  const day = Math.floor(now / 86400) * 86400;
  const [, write] = await db.batch([
    db
      .prepare("DELETE FROM email_challenges WHERE issued_at<?")
      .bind(now - 86400),
    db
      .prepare(
        `INSERT INTO email_challenges(id,email,digest,issued_at,expires_at,client_ip,assisted)
     SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM email_challenges WHERE email=? AND issued_at>?)
     AND (SELECT count(*) FROM email_challenges WHERE issued_at>=?)<?
     AND (SELECT count(*) FROM email_challenges WHERE client_ip=? AND issued_at>?)<?
     AND (?=0 OR (
       (SELECT count(*) FROM email_challenges WHERE assisted=1 AND client_ip=? AND issued_at>?)<?
       AND (SELECT count(*) FROM email_challenges WHERE assisted=1 AND issued_at>=?)<?
     ))`,
      )
      .bind(
        id,
        email,
        digest,
        now,
        now + limits.code_ttl_seconds,
        ip,
        assisted,
        email,
        now - limits.email_cooldown_seconds,
        day,
        limits.daily_send_limit,
        ip,
        now - 3600,
        limits.ip_hourly_limit,
        assisted,
        ip,
        now - 86400,
        limits.assisted_ip_daily_limit,
        day,
        limits.assisted_daily_limit,
      ),
    db
      .prepare(
        `UPDATE email_challenges SET consumed=1 WHERE email=? AND id<>? AND consumed=0
    AND EXISTS(SELECT 1 FROM email_challenges WHERE id=?)`,
      )
      .bind(email, id, id),
  ]);
  return write.meta.changes === 1;
}
async function verify(request, db, policy, limits, pepper, body, now) {
  const { challenge_id: id, code } = body;
  if (
    typeof id !== "string" ||
    typeof code !== "string" ||
    !/^[a-fA-F0-9]{32}$/.test(id) ||
    !/^\d{8}$/.test(code)
  )
    return denied();
  const row = await db
    .prepare(
      `UPDATE email_challenges
 SET consumed=(digest=?), attempts=attempts+(digest<>?)
 WHERE id=? AND consumed=0 AND expires_at>? AND attempts<? RETURNING consumed,email`,
    )
    .bind(
      mac(pepper, id, code),
      mac(pepper, id, code),
      id,
      now,
      limits.max_attempts,
    )
    .first();
  if (!row?.consumed) return denied();
  // Create at most one subscription per verified address. Ambiguity fails closed.
  const [, found] = await db.batch([
    db
      .prepare(
        `INSERT INTO users(username,email,uuid,sub_token,created_at)
     SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM users WHERE lower(trim(email))=?)`,
      )
      .bind(
        "user_" + rand(),
        row.email,
        crypto.randomUUID(),
        "sub_" + rand(),
        now,
        row.email,
      ),
    db
      .prepare(
        "SELECT id,sub_token,enabled FROM users WHERE lower(trim(email))=? LIMIT 2",
      )
      .bind(row.email),
  ]);
  if (found.results.length !== 1)
    return fail(
      409,
      "E_EMAIL_SHARED",
      "邮箱对应多个订阅，请使用原订阅链接登录。",
    );
  const user = found.results[0];
  if (!user.enabled) return denied();
  const cookie = await establish(db, request, user.id, policy, undefined);
  if (!cookie) return denied();
  return result(
    200,
    { ok: true, data: { sub_token: user.sub_token } },
    { "Set-Cookie": cookie },
  );
}

export async function emailAuth(request, env, policy, limits, send = fetch) {
  const {
    PRIVATE: db,
    PROXY_STUDIO_EMAIL_OTP_PEPPER: pepper,
    PROXY_STUDIO_TURNSTILE_SITE_KEY: site,
    PROXY_STUDIO_TURNSTILE_SECRET: secret,
    PROXY_STUDIO_TURNSTILE_HOSTNAME: hostname,
    PROXY_STUDIO_RESEND_API_KEY: apiKey,
    PROXY_STUDIO_EMAIL_FROM: sender,
  } = env;
  if (
    ![pepper, site, secret, hostname, apiKey, sender].every(
      (v) => typeof v === "string" && v.trim(),
    ) ||
    pepper.length < 32
  )
    return fail(503, "E_EMAIL_DISABLED", "邮箱登录暂不可用。");
  const path = new URL(request.url).pathname;
  if (request.method === "GET" && path === "/api/v1/auth/email/settings")
    return result(200, { ok: true, data: { site_key: site, action } });
  if (
    request.method !== "POST" ||
    !["/api/v1/auth/email/code", "/api/v1/auth/email/verify"].includes(path)
  )
    return fail(404, "E_NOT_FOUND", "接口不存在");
  const origin = request.headers.get("Origin");
  if (origin !== null && origin !== policy.origin) return check();
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim() !==
    "application/json"
  )
    return denied();
  try {
    const body = await request.json();
    const now = Math.floor(Date.now() / 1000);
    if (path.endsWith("/verify"))
      return await verify(request, db, policy, limits, pepper, body, now);
    const email = address(body.email);
    if (!email) return fail(400, "E_EMAIL_INVALID", "请输入有效的邮箱地址。");
    const token = body.turnstile_token;
    if (typeof token !== "string" || token.length > 2048) return check();
    // Assisted delivery is available only behind the same verified bot gate.
    if (!token && env.ASSISTED_EMAIL_ENABLED !== "1") return check();
    const post = (url, data, headers = {}) =>
      send(url, {
        method: "POST",
        redirect: "manual",
        signal: AbortSignal.timeout(12000),
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(data),
      });
    if (token) {
      const response = await post(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        { secret, response: token },
      );
      if (!response.ok) return unavailable();
      const verified = await response.json();
      if (
        verified.success !== true ||
        verified.hostname !== hostname ||
        verified.action !== action
      )
        return check();
    }
    const id = rand();
    const code = String(randomInt(100000000)).padStart(8, "0");
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (
      !(await reserve(
        db,
        limits,
        email,
        ip,
        Number(!token),
        id,
        mac(pepper, id, code),
        Math.floor(Date.now() / 1000),
      ))
    )
      return limited();
    const text = limits.message
      .replaceAll("{code}", code)
      .replaceAll(
        "{minutes}",
        String(Math.floor(limits.code_ttl_seconds / 60)),
      );
    const sent = await post(
      "https://api.resend.com/emails",
      {
        from: sender,
        to: [email],
        subject: limits.subject,
        text,
        tags: [{ name: "purpose", value: "proxy-account-code" }],
      },
      {
        Authorization: "Bearer " + apiKey,
        "Idempotency-Key": "proxy-email-otp/" + id,
      },
    );
    if (sent.status === 429) return limited();
    if (!sent.ok) return unavailable();
    return result(200, {
      ok: true,
      data: { challenge_id: id, expires_in: limits.code_ttl_seconds },
    });
  } catch {
    return unavailable();
  }
}
