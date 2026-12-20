import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { emailAuth } from "./email.mjs";
import policy from "./generated/account.json" with { type: "json" };
import limits from "./generated/email.json" with { type: "json" };

test("D1 email: provider checks, cooldown, attempts and atomic single-use verification", async (t) => {
  const db = await fixture(t);
  const env = {
    PRIVATE: db,
    PROXY_STUDIO_EMAIL_OTP_PEPPER: crypto.randomUUID(),
    PROXY_STUDIO_TURNSTILE_SITE_KEY: "site",
    PROXY_STUDIO_TURNSTILE_SECRET: "fixture",
    PROXY_STUDIO_TURNSTILE_HOSTNAME: "lilyco42.top",
    PROXY_STUDIO_RESEND_API_KEY: "fixture",
    PROXY_STUDIO_EMAIL_FROM: "local@example.test",
  };
  const codes = [];
  const mock = async (url, opts) => {
    const message = JSON.parse(opts.body);
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify")
      return Response.json({
        success: true,
        action: "email_account",
        hostname:
          message.response === "fixture" ? "lilyco42.top" : "other.example",
      });
    assert.equal(url, "https://api.resend.com/emails");
    codes.push(message.text.match(/\d{8}/)[0]);
    return Response.json({ id: "sample" });
  };
  const call = (route, data) =>
    emailAuth(
      new Request(policy.origin + "/api/v1/auth/email/" + route, {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: policy.origin },
        body: JSON.stringify(data),
      }),
      env,
      policy,
      limits,
      mock,
    );
  const issue = (email, turnstile_token = "fixture") =>
    call("code", { email, turnstile_token });
  const verify = (challenge_id, code) => call("verify", { challenge_id, code });
  assert.equal((await issue("invalid")).status, 400);
  assert.equal((await issue("test@example.test", "")).status, 403);
  assert.equal((await issue("test@example.test", "other")).status, 403);
  assert.equal(codes.length, 0);
  const requests = await Promise.all([
    issue("test@example.test"),
    issue("TEST@example.test"),
  ]);
  assert.deepEqual(requests.map((r) => r.status).sort(), [200, 429]);
  const { challenge_id } = (await requests.find((r) => r.ok).json()).data;
  const replies = await Promise.all(
    Array.from({ length: 6 }, () => verify(challenge_id, codes[0])),
  );
  assert.equal(replies.filter((r) => r.status === 401).length, 5);
  const success = replies.find((r) => r.status === 200);
  assert.ok(success.headers.get("Set-Cookie").includes("HttpOnly"));
  const user = await db
    .prepare("SELECT sub_token FROM users WHERE email='test@example.test'")
    .first();
  assert.equal((await success.json()).data.sub_token, user.sub_token);
  const next = (await (await issue("another@example.test")).json()).data;
  const wrong = codes[1] === "00000000" ? "00000001" : "00000000";
  for (let i = 0; i < limits.max_attempts; i++)
    assert.equal((await verify(next.challenge_id, wrong)).status, 401);
  assert.equal((await verify(next.challenge_id, codes[1])).status, 401);
  const expired = (await (await issue("third@example.test")).json()).data;
  await db.exec("UPDATE email_challenges SET expires_at=0");
  assert.equal((await verify(expired.challenge_id, codes[2])).status, 401);
});
