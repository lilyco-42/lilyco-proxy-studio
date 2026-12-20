import {
  authorize,
  exchange,
  identity,
  revoke,
  issueSession,
} from "./account-ledger.mjs";
const cookieName = "__Host-lilyco_account";
const secret = /^[a-zA-Z0-9_-]{43}$/;
function sessionCookie(headers) {
  const tokens = (headers.get("cookie") ?? "")
    .split(";")
    .map((pair) => pair.trim())
    .filter((pair) => pair.startsWith(cookieName + "="));
  const token = tokens[0]?.slice(cookieName.length + 1);
  return tokens.length === 1 && secret.test(token) ? token : null;
}
function cookie(value, seconds) {
  return (
    cookieName +
    "=" +
    value +
    "; Max-Age=" +
    seconds +
    "; Path=/; Secure; HttpOnly; SameSite=Lax"
  );
}
function exact(body, keys) {
  return (
    body &&
    typeof body === "object" &&
    Object.keys(body).length === keys.length &&
    keys.every((k) => Object.hasOwn(body, k) && typeof body[k] === "string")
  );
}
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
const error = (status, code) =>
  Response.json({ ok: false, code }, { status, headers });
const bad = () => error(400, "E_ACCOUNT_REQUEST_INVALID");
const unauthorized = () => error(401, "E_ACCOUNT_LOGIN_REQUIRED");
const redirect = (url) =>
  new Response(null, {
    status: 303,
    headers: { ...headers, Location: url.toString() },
  });

// Called from a trusted authentication handler only. Never accept userId from HTTP.
export async function establish(db, request, userId, policy, credential) {
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== policy.origin) return null;
  const token = await issueSession(
    db,
    userId,
    sessionCookie(request.headers),
    Math.floor(Date.now() / 1000),
    policy,
    credential,
  );
  return token ? cookie(token, policy.session_seconds) : null;
}

export async function account(request, env, policy) {
  const url = new URL(request.url);
  const db = env.PRIVATE;
  const now = Math.floor(Date.now() / 1000);
  const token = sessionCookie(request.headers);
  const route = request.method + " " + url.pathname;
  try {
    if (route === "GET /api/v1/account/session") {
      const user = token && (await identity(db, token, now));
      return user ? Response.json(user, { headers }) : unauthorized();
    }
    if (route === "POST /api/v1/account/logout") {
      const origin = request.headers.get("Origin");
      if (origin !== null && origin !== policy.origin) return bad();
      if (token) await revoke(db, token);
      return new Response(null, {
        status: 204,
        headers: { ...headers, "Set-Cookie": cookie("", 0) },
      });
    }
    if (route === "GET /api/v1/account/authorize") {
      const params = Object.fromEntries(url.searchParams);
      if (
        url.searchParams.size !== 3 ||
        !exact(params, ["client_id", "state", "code_challenge"])
      )
        return bad();
      const { client_id, state, code_challenge } = params;
      if (
        !Object.hasOwn(policy.callbacks, client_id) ||
        !/^[a-zA-Z0-9_-]{32,128}$/.test(state) ||
        !secret.test(code_challenge)
      )
        return bad();
      const code =
        token &&
        (await authorize(db, token, client_id, code_challenge, now, policy));
      const next = new URL(
        code ? policy.callbacks[client_id] : "/account/",
        policy.origin,
      );
      next.search = new URLSearchParams(
        code ? { code, state } : params,
      ).toString();
      return redirect(next);
    }
    if (route === "POST /api/v1/account/token") {
      if (
        request.headers.get("content-type")?.split(";")[0].trim() !==
        "application/json"
      )
        return bad();
      const body = await request.json().catch(() => null);
      if (!exact(body, ["client_id", "code", "code_verifier"])) return bad();
      const { client_id, code, code_verifier } = body;
      if (
        !Object.hasOwn(policy.callbacks, client_id) ||
        !secret.test(code) ||
        !/^[a-zA-Z0-9_-]{43,128}$/.test(code_verifier)
      )
        return bad();
      const user = await exchange(
        db,
        code,
        client_id,
        code_verifier,
        now,
        policy,
      );
      return user ? Response.json(user, { headers }) : unauthorized();
    }
    return error(404, "E_NOT_FOUND");
  } catch {
    return error(503, "E_ACCOUNT_UNAVAILABLE");
  }
}
