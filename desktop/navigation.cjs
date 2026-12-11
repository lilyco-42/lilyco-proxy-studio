const { PORTAL_ORIGIN } = require("./config.cjs");

const RELEASE_URL = "https://github.com/lilyco-42/lilyco-proxy-studio/releases/tag/client-v0.1.0";
const PAYMENT_DOMAINS = ["alipay.com", "afdian.com", "afdian.net", "stripe.com"];

function allowedNavigation(value) {
  let url;
  try { url = new URL(value); } catch { return "deny"; }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return "deny";
  if (url.origin === PORTAL_ORIGIN) return "portal";
  if (url.href === RELEASE_URL) return "download";
  if (PAYMENT_DOMAINS.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) {
    return "payment";
  }
  return "deny";
}

module.exports = { allowedNavigation };
