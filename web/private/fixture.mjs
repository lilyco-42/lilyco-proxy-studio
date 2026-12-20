import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(
  new URL("../../community/package.json", import.meta.url),
);
const { Miniflare, convertV4MiniflareOptions } = require("miniflare");
const schema =
  readFileSync(new URL("../../src/store.rs", import.meta.url), "utf8") +
  readFileSync(
    new URL("../../src/ecosystem_wallet.rs", import.meta.url),
    "utf8",
  );

export async function service(t) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: "test",
          modules: true,
          script: readFileSync(
            new URL("./generated/bundle/worker.js", import.meta.url),
            "utf8",
          ),
          compatibilityDate: "2026-10-01",
          compatibilityFlags: ["nodejs_compat"],
          bindings: { LILYCO_RECEIPT_SECRET: crypto.randomUUID() },
          d1Databases: ["PRIVATE"],
        },
      ],
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("PRIVATE");
  for (const table of [
    "users",
    "resource_identities",
    "resource_sessions",
    "resource_codes",
    "account_holds",
    "account_credentials",
    "auth_failures",
    "email_challenges",
    "ecosystem_wallets",
    "ecosystem_orders",
    "ecosystem_wallet_ledger",
  ]) {
    const sql = schema.match(
      new RegExp("CREATE TABLE IF NOT EXISTS " + table + " \\([\\s\\S]+?\\);"),
    )[0];
    await db.prepare(sql).run();
  }
  await db
    .prepare(
      "INSERT INTO users(id,username,uuid,sub_token,created_at) VALUES(1,'fixture','local','sample',1)",
    )
    .run();

  await db.exec(
    "CREATE TABLE points_accounts(user_id INTEGER PRIMARY KEY, balance INTEGER NOT NULL,paid_balance INTEGER NOT NULL,bonus_balance INTEGER NOT NULL,non_withdrawable INTEGER NOT NULL,updated_at TEXT NOT NULL)",
  );
  await db.exec(
    "CREATE TABLE points_ledger(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL,delta INTEGER NOT NULL,balance_after INTEGER NOT NULL,reason TEXT NOT NULL,reference TEXT,created_at TEXT NOT NULL,meta TEXT NOT NULL, UNIQUE(user_id,reference))",
  );
  await db.exec(
    "ALTER TABLE email_challenges ADD COLUMN client_ip TEXT NOT NULL DEFAULT ''",
  );
  await db.exec(
    "ALTER TABLE email_challenges ADD COLUMN assisted INTEGER NOT NULL DEFAULT 0",
  );
  return { db, fetch: mf.dispatchFetch.bind(mf) };
}

export async function fixture(t) {
  return (await service(t)).db;
}
