const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildConfig } = require("./config.cjs");
const { allowedNavigation } = require("./navigation.cjs");

test("configuration creates a loopback listener and keeps subscription node credentials scoped to the core", () => {
  const cfg = buildConfig({ outbounds: [
    { type: "direct", tag: "direct" },
    { type: "hysteria2", tag: "node", server: "example.org", server_port: 443, password: "test",
      tls: { enabled: true, certificate_path: "/unused", server_name: "example.org" } },
  ] }, 23412);
  assert.deepEqual(cfg.inbounds, [{ type: "mixed", tag: "lilyco-local", listen: "127.0.0.1", listen_port: 23412 }]);
  assert.equal(cfg.outbounds[1].password, "test");
  assert.equal(cfg.outbounds[1].tls.certificate_path, undefined);
  assert.equal(cfg.route.final, "lilyco-auto");
});

test("empty and disabled subscriptions do not fall back to an unrestricted direct connection", () => {
  assert.throws(() => buildConfig({ outbounds: [{ type: "block", tag: "expired" }] }, 23412), /没有可用节点/);
});

test("only Lilyco, provider checkout and the official client release are allowed", () => {
  assert.equal(allowedNavigation("https://lilyco42.top/#/shop"), "portal");
  assert.equal(allowedNavigation("https://openapi.alipay.com/gateway.do"), "payment");
  assert.equal(allowedNavigation("https://www.afdian.com/order"), "payment");
  assert.equal(allowedNavigation("https://checkout.stripe.com/pay"), "payment");
  assert.equal(allowedNavigation("https://alipay.com.example.org/"), "deny");
  assert.equal(allowedNavigation("clash://install-config"), "deny");
});
