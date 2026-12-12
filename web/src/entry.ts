// Preserve the deployed Studio when the API release trails this repository.
const landing = () =>
  location.pathname === "/" && !location.search && !location.hash;
const initial = landing();
window.addEventListener("hashchange", () => {
  if (landing() !== initial) location.reload();
});

const studio = document.getElementById("root")?.dataset.studio;
if (initial) {
  void import("./portal/Portal");
} else if (studio && /^\.\/assets\/index-[\w-]+\.js$/.test(studio)) {
  const style = document.getElementById("root")?.dataset.style;
  if (style && /^\.\/assets\/index-[\w-]+\.css$/.test(style)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = style;
    document.head.append(link);
  }
  const script = document.createElement("script");
  script.type = "module";
  script.src = studio;
  document.head.append(script);
} else {
  void import("./main");
}
