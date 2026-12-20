import { emailAuth } from "./email.mjs";
import emailPolicy from "./generated/email.json" with { type: "json" };
import { login } from "./login.mjs";
import limits from "./generated/password.json" with { type: "json" };
import { account } from "./account.mjs";
import { membership } from "./membership.mjs";
import policy from "./generated/account.json" with { type: "json" };
import catalog from "../dist-edge/public-skus.json" with { type: "json" };

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/v1/auth/email/"))
      return emailAuth(request, env, policy, emailPolicy);
    if (request.method === "POST" && path === "/api/v1/auth/password/login")
      return login(request, env.PRIVATE, policy, limits);
    if (path.startsWith("/api/v1/account/"))
      return account(request, env, policy);
    if (path.startsWith("/api/v1/ecosystem/"))
      return membership(request, env, catalog);
    return new Response(null, { status: 404 });
  },
};
