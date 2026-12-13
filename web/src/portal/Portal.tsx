import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  BookOpen,
  Music2,
  Images,
  Activity,
  ShoppingBag,
  Globe,
  Download,
  UserRound,
  CodeXml,
  Search,
  X,
  Orbit,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import { resourcesCatalog } from "../lib/resources";
import {
  usePreferences,
  Preferences,
  type PreferenceLabels,
} from "./preferences";
import { IrisScene, type IrisTone } from "./iris/IrisScene";
import { PortalLink, RouteSignal } from "./iris/RouteSignal";
import "./iris/iris.css";
import "./theme.css";
import "./portal.css";

// TOML mirrors the existing app catalog followed by Studio links.
type Copy = PreferenceLabels & {
  opening: string;
  slow: string;
  explore: string;
  palette: string;
  tones: string[];
  top: string;
  home: string;
  headline: string;
} & Record<
    | "title"
    | "intro"
    | "search"
    | "clear"
    | "empty"
    | "results"
    | "apps"
    | "services"
    | "skip",
    string
  > & { names: string[]; details: string[] };
declare const __PORTAL__: Record<"zh" | "en", Copy>;
const icons = [
  BookOpen,
  Music2,
  Images,
  Activity,
  ShoppingBag,
  Globe,
  Download,
  UserRound,
  CodeXml,
];
const destinations = [
  ...resourcesCatalog.items.map((item) => item.href),
  "/#/home",
  "/#/shop",
  "/#/nodes",
  "/#/guide",
  "/account/",
  "/docs",
];
const entries = destinations.map((href, id) => ({ href, id, Icon: icons[id] }));
function Portal() {
  const state = usePreferences();
  const t = __PORTAL__[state.language];
  const [tone, setTone] = useState<IrisTone>("dusk");
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    document.title = t.title;
  }, [t]);
  const term = query.trim().toLowerCase();
  const matches = entries.filter(({ id }) =>
    Object.values(__PORTAL__).some((copy) =>
      [copy.names[id], copy.details[id]].some((text) =>
        text.toLowerCase().includes(term),
      ),
    ),
  );
  function clear() {
    setQuery("");
    input.current?.focus();
  }
  const jump = (id: string) => {
    if (id === "services") setQuery("");
    requestAnimationFrame(() => {
      document.getElementById(id)?.focus({ preventScroll: true });
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    });
  };
  function row({ href, id, Icon }: (typeof entries)[number]) {
    return (
      <PortalLink
        key={href}
        href={href}
        data-app={id}
        className="lp-row"
        referrerPolicy="no-referrer"
      >
        <span className="lp-symbol">
          <Icon size={24} strokeWidth={1.7} aria-hidden />
        </span>
        <span>
          {t.names[id]}
          <small>{t.details[id]}</small>
        </span>
        <ArrowUpRight size={19} aria-hidden />
      </PortalLink>
    );
  }
  return (
    <div
      className="lp"
      data-lilyco-theme="moji"
      data-mode={state.mode}
      data-sky={tone}
    >
      <RouteSignal loading={t.opening} slow={t.slow} />
      <a
        href="#content"
        className="lp-skip"
        onClick={(e) => {
          e.preventDefault();
          input.current?.focus();
        }}
      >
        {t.skip}
      </a>
      <div className="lp-night">
        <header id="start" tabIndex={-1}>
          <a className="lp-logo" href="/" aria-label={"Lilyco · " + t.home}>
            <Orbit aria-hidden size={30} /> Lilyco
          </a>
          <nav aria-label={t.title}>
            <button onClick={() => jump("apps")}>{t.apps}</button>
            <button onClick={() => jump("services")}>{t.services}</button>
            <PortalLink href="/?setup=verge">
              {__BOOT__[state.language].tutorial}
            </PortalLink>
            <PortalLink href="/docs">{t.names[8]}</PortalLink>
          </nav>
          <Preferences state={state} labels={t} />
        </header>
        <section className="lp-hero" aria-labelledby="lp-name">
          <div className="lp-copy">
            <div className="lp-kicker">{t.headline}</div>
            <h1 id="lp-name">
              Lilyco<span aria-hidden>✦</span>
            </h1>
            <p>{t.intro}</p>
            <div className="lp-actions">
              <button onClick={() => jump("apps")}>
                {t.explore}
                <ArrowDown size={18} aria-hidden />
              </button>
              <PortalLink href="#/home">
                {t.names[3]}
                <ArrowUpRight size={18} aria-hidden />
              </PortalLink>
            </div>
          </div>
          <div className="lp-art">
            <IrisScene tone={tone} />
            <div className="lp-swatches" role="group" aria-label={t.palette}>
              {(["dusk", "tide", "rose"] as const).map((key, i) => (
                <button
                  key={key}
                  aria-label={t.tones[i]}
                  title={t.tones[i]}
                  aria-pressed={tone === key}
                  onClick={() => setTone(key)}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
      <main id="content" tabIndex={-1}>
        <div className="lp-tools">
          <h2 id="apps" tabIndex={-1}>
            {t.apps}
          </h2>
          <div className="lp-search" role="search">
            <Search size={18} aria-hidden />
            <input
              ref={input}
              type="text"
              aria-label={t.search}
              placeholder={t.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (!e.nativeEvent.isComposing && e.key === "Escape") clear();
              }}
            />
            {query && (
              <button aria-label={t.clear} onClick={clear}>
                <X size={18} />
              </button>
            )}
          </div>
        </div>
        <div role="status">
          {term &&
            (matches.length
              ? t.results.replace("{n}", String(matches.length))
              : t.empty)}
        </div>
        {term ? (
          <section className="lp-grid">{matches.map(row)}</section>
        ) : (
          <>
            <section aria-labelledby="apps" className="lp-grid">
              {entries.slice(0, 3).map(row)}
            </section>
            <PortalLink className="lp-how" href="/?setup=verge">
              {__BOOT__[state.language].tutorial} ↗
            </PortalLink>
            <h2 id="services" tabIndex={-1}>
              {t.services}
            </h2>
            <section aria-labelledby="services" className="lp-grid lp-services">
              {entries.slice(3).map(row)}
            </section>
          </>
        )}
      </main>
      <footer>
        <span>© Lilyco</span>
        <button onClick={() => jump("start")}>
          {t.top} <ArrowUp size={16} aria-hidden />
        </button>
      </footer>
    </div>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<Portal />);
