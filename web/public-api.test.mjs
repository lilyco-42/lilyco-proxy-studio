import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "./edge.mjs";

const root = "https://lilyco42.top/api/v1/";
const request = (path, init) => new Request(root + path, init);
function database(t) {
  const db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(new URL("./public-catalog.sql", import.meta.url), "utf8"),
  );
  t.after(() => db.close());
  return {
    db,
    CATALOG: {
      prepare: (sql) => ({
        bind: (...params) => ({
          run: () => db.prepare(sql).run(...params),
          first: () => db.prepare(sql).get(...params),
        }),
      }),
    },
  };
}
test("only anonymous session requests short circuit, never positive auth", async (t) => {
  const back = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("origin"),
  );
  for (const cookie of ["", "lang=zh"]) {
    const r = await worker.fetch(
      request("account/session", { headers: { cookie } }),
      {},
    );
    assert.equal(r.status, 401);
    assert.equal(r.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await r.json(), {
      ok: false,
      code: "E_ACCOUNT_LOGIN_REQUIRED",
    });
  }
  assert.equal(back.mock.callCount(), 0);
  for (const req of [
    request("account/session", {
      headers: { cookie: "a=1; lilyco_session=opaque" },
    }),
    request("account/session", {
      headers: { cookie: "a=1; __Host-lilyco_account=opaque" },
    }),
    request("account/session", { headers: { authorization: "Bearer test" } }),
    request("account/session?x=1"),
    request("account/session", { method: "POST" }),
    request("account/logout"),
    request("plans", { headers: { "X-Admin-Token": "test" } }),
    request("admin/plans"),
    request("nodes/active-users"),
    request("announcements?live=1"),
  ]) {
    assert.equal(await (await worker.fetch(req, {})).text(), "origin");
    assert.equal(back.mock.calls.at(-1).arguments[0], req);
  }
});

test("scheduled reads strip private fields, preserve good rows and expire", async (t) => {
  const env = database(t);
  let invalid = false;
  const back = t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url instanceof Request) return new Response("origin");
    assert.deepEqual(init.headers, { Accept: "application/json" });
    assert.equal(init.redirect, "manual");
    const data = url.endsWith("announcements")
      ? [
          {
            id: 1,
            title: "News",
            body: "public",
            created_at: 1,
            pinned: true,
            level: "info",
            private: "excluded",
          },
        ]
      : [];
    if (invalid && url.endsWith("announcements"))
      return Response.json({ ok: true, data: [{ id: 1 }] });
    return Response.json({ ok: true, data });
  });
  assert.equal(
    (await worker.fetch(request("plans"), env)).headers.get(
      "x-lilyco-delivery",
    ),
    "origin-refresh",
  );
  await worker.scheduled({}, env);
  assert.equal(
    env.db.prepare("SELECT count(*) AS n FROM public_catalog").get().n,
    3,
  );
  invalid = true;
  await assert.rejects(worker.scheduled({}, env), /announcements/);
  for (const path of ["announcements", "plans", "nodes"]) {
    const r = await worker.fetch(request(path), env);
    assert.equal(r.headers.get("x-lilyco-delivery"), "worker");
    assert.equal(
      (await r.json()).data.length,
      path === "announcements" ? 1 : 0,
    );
    const head = await worker.fetch(request(path, { method: "HEAD" }), env);
    assert.equal(await head.text(), "");
  }
  assert.doesNotMatch(
    env.db
      .prepare(
        "SELECT body FROM public_catalog WHERE path LIKE '%announcements'",
      )
      .get().body,
    /private/,
  );
  env.db.exec("UPDATE public_catalog SET refreshed_ms=0");
  assert.equal(
    (await worker.fetch(request("plans"), env)).headers.get(
      "x-lilyco-delivery",
    ),
    "origin-refresh",
  );
  assert.equal(back.mock.callCount(), 8);
  assert.equal(
    (await worker.fetch(request("plans"), env)).headers.get(
      "x-lilyco-delivery",
    ),
    "worker",
  );
  assert.equal(
    await (await worker.fetch(request("announcements"), env)).text(),
    "origin",
  );
  assert.equal(back.mock.callCount(), 10);
});
