// Only Rust's anonymous response fields may enter this database.
const shapes = new Map([
  [
    "/api/v1/nodes",
    {
      number: "id port latency_ms load_pct multiplier",
      string: "name region protocol host sni",
      boolean: "enabled",
    },
  ],
  [
    "/api/v1/plans",
    {
      number: "id price_cny traffic_gb duration_days speed_limit_mbps",
      string: "code name tagline",
      boolean: "enabled featured",
    },
  ],
  [
    "/api/v1/announcements",
    {
      number: "id created_at",
      string: "title body level",
      boolean: "pinned",
    },
  ],
]);
const origin = "https://lilyco42.top";
const maxAge = 120_000;

function validated(path, payload) {
  if (payload?.ok !== true || !Array.isArray(payload.data))
    throw Error("Unexpected public response");
  const shape = shapes.get(path);
  const data = payload.data.map((row) => {
    const item = {};
    for (const [type, keys] of Object.entries(shape)) {
      for (const key of keys.split(" ")) {
        if (
          typeof row[key] !== type ||
          (type === "number" && !Number.isFinite(row[key]))
        )
          throw Error("Invalid public field");
        item[key] = row[key];
      }
    }
    if ("enabled" in item && !item.enabled) throw Error("Non-public entry");
    if (path === "/api/v1/nodes" && typeof row.dialer_proxy === "string")
      item.dialer_proxy = row.dialer_proxy;
    return item;
  });
  return JSON.stringify({ ok: true, data });
}

// Same-zone Worker Routes use fetch to reach the existing origin. Never
// forward a visitor's cookies or authorization into the scheduled refresh.
async function refreshPath(env, path) {
  const started = Date.now();
  const response = await fetch(origin + path, {
    headers: { Accept: "application/json" },
    redirect: "manual",
    signal: AbortSignal.timeout(8000),
  });
  if (
    response.status !== 200 ||
    response.headers.has("Set-Cookie") ||
    !response.headers.get("Content-Type")?.startsWith("application/json")
  )
    throw Error("Invalid public response");
  const body = validated(path, await response.json());
  await env.CATALOG.prepare(
    "INSERT INTO public_catalog(path, body, refreshed_ms) VALUES (?, ?, ?) " +
      "ON CONFLICT(path) DO UPDATE SET body=excluded.body, refreshed_ms=excluded.refreshed_ms " +
      "WHERE public_catalog.refreshed_ms < excluded.refreshed_ms",
  )
    .bind(path, body, started)
    .run();
  return body;
}
export async function refreshCatalog(env) {
  const results = await Promise.allSettled(
    [...shapes.keys()].map((path) => refreshPath(env, path)),
  );
  const failed = [...shapes.keys()]
    .map((path, i) => ({ path, result: results[i] }))
    .filter(({ result }) => result.status === "rejected");
  if (failed.length)
    throw Error(
      "Catalog refresh failed: " +
        failed
          .map(
            ({ path, result }) =>
              `${path} (${result.reason?.message ?? result.reason})`,
          )
          .join(", "),
    );
}

function json(request, body, status) {
  return new Response(request.method === "HEAD" ? null : body, {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "X-Lilyco-Delivery": "worker",
    },
  });
}

export async function publicAPI(request, env, path) {
  if (
    ["Authorization", "X-Admin-Token", "X-Lilyco-Admin"].some((k) =>
      request.headers.has(k),
    )
  )
    return fetch(request);
  if (path === "/api/v1/account/session") {
    // No cookie means no session. All possible credentials go to the live
    // ledger for validation, including duplicate and malformed cookies.
    const cookie = request.headers.get("Cookie") || "";
    if (cookie.includes("lilyco_session") || cookie.includes("__Host-lilyco_account"))
      return fetch(request);
    return json(request, '{"code":"E_ACCOUNT_LOGIN_REQUIRED","ok":false}', 401);
  }
  if (path === "/api/v1/ecosystem/catalog") {
    const result = await env.ASSETS.fetch(
      new Request(origin + "/public-skus.json"),
    );
    if (
      result.status !== 200 ||
      !result.headers.get("content-type")?.includes("application/json")
    )
      return fetch(request);
    return json(request, await result.text(), 200);
  }
  if (!shapes.has(path)) return fetch(request);
  try {
    const row = await env.CATALOG.prepare(
      "SELECT body, refreshed_ms FROM public_catalog WHERE path = ?",
    )
      .bind(path)
      .first();
    const age = Date.now() - row?.refreshed_ms;
    if (age >= 0 && age < maxAge)
      return json(request, validated(path, JSON.parse(row.body)), 200);
    // Warm an empty/expired row after rollout or a missed schedule. Never
    // report this as a D1 hit or pass a visitor's credentials to the refresh.
    const result = json(request, await refreshPath(env, path), 200);
    result.headers.set("X-Lilyco-Delivery", "origin-refresh");
    return result;
  } catch {
    console.warn("Public catalog unavailable", path);
  }
  return fetch(request);
}
