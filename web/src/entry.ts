// The boot UI lives inside #root until the selected React tree actually mounts.
const landing = () =>
  location.pathname === "/" && !location.search && !location.hash;
const initial = landing();
const tutorial =
  location.pathname === "/setup" ||
  location.pathname === "/setup/" ||
  (location.pathname === "/" &&
    ["?setup=verge", "?setup=verge&case=paused"].includes(location.search) &&
    !location.hash);
const downloadsCenter =
  location.pathname === "/downloads" || location.pathname === "/downloads/";
window.addEventListener("hashchange", () => {
  if (landing() !== initial) location.reload();
});
function language() {
  let choice;
  try {
    choice = localStorage.getItem("lyco.language");
  } catch {
    /* private browser */
  }
  return choice === "en" || choice === "zh"
    ? choice
    : navigator.language.toLowerCase().startsWith("zh")
      ? "zh"
      : "en";
}
const locale = language();
const copy = __BOOT__[locale];
if (location.pathname === "/account" || location.pathname === "/account/") {
  document.title = copy.account;
  document.querySelector('meta[name="description"]')?.setAttribute("content", copy.account_intro);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", copy.account);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", copy.account_intro);
  document.querySelector('link[rel="canonical"]')?.remove();
  document.querySelector('meta[property="og:url"]')?.remove();
}
const message = document.getElementById("ly-message");
const retry = document.getElementById("ly-retry");
const root = document.getElementById("root");
if (message) {
  message.textContent = initial ? copy.loading : copy.studio;
  message.parentElement!.lang = locale;
}
if (retry) retry.textContent = copy.retry;
const watchdog = setTimeout(() => {
  if (message?.isConnected) message.textContent = copy.slow;
}, 4000);
function fail() {
  clearTimeout(watchdog);
  if (message?.isConnected) message.textContent = copy.error;
}
if (!initial && !tutorial && !downloadsCenter && location.pathname === "/" && root) {
  const back = document.createElement("a");
  back.id = "ly-return";
  back.textContent = "←  Lilyco · " + copy.home;
  back.lang = locale;
  back.href = "/";
  const nav = document.createElement("nav");
  nav.style.cssText =
    "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:light-dark(#f5f5f5,#171717);border-bottom:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08))";
  const guide = document.createElement("a");
  guide.href = "/setup/";
  guide.textContent = copy.tutorial + " ↗";
  guide.style.cssText =
    "color:light-dark(#1157ce,#a1c9ff);padding:10px 16px;font:500 14px/20px system-ui;text-decoration:none";
  guide.lang = locale;
  nav.append(back, guide);
  root.before(nav);
}
// Preserve the deployed Studio when the API release trails this repository.
const studio = root?.dataset.studio;
if (tutorial) {
  void import("./portal/Tutorial").catch(fail);
} else if (downloadsCenter) {
  void import("./portal/Downloads").catch(fail);
} else if (initial) {
  void import("./portal/Portal").catch(fail);
} else if (studio && /^\.\/assets\/index-[\w-]+\.js$/.test(studio)) {
  const style = root?.dataset.style;
  if (style && /^\.\/assets\/index-[\w-]+\.css$/.test(style)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = style;
    document.head.append(link);
  }
  const script = document.createElement("script");
  script.type = "module";
  script.src = studio;
  script.onerror = fail;
  document.head.append(script);
} else {
  void import("./main").catch(fail);
}
