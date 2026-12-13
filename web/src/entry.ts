// The boot UI lives inside #root until the selected React tree actually mounts.
const landing = () =>
  location.pathname === "/" && !location.search && !location.hash;
const initial = landing();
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
if (!initial && location.pathname === "/" && root) {
  const back = document.createElement("a");
  back.id = "ly-return";
  back.textContent = "←  Lilyco · " + copy.home;
  back.lang = locale;
  back.href = "/";
  root.before(back);
}
// Preserve the deployed Studio when the API release trails this repository.
const studio = root?.dataset.studio;
if (initial) {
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
