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
  Flower2,
} from "lucide-react";
import { resourcesCatalog } from "../lib/resources";
import {
  usePreferences,
  Preferences,
  type PreferenceLabels,
} from "./preferences";
import "./theme.css";
import "./portal.css";

// TOML mirrors the existing app catalog followed by Studio links.
type Copy = PreferenceLabels &
  Record<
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
  function row({ href, id, Icon }: (typeof entries)[number]) {
    return (
      <a key={href} href={href} className="lp-row" referrerPolicy="no-referrer">
        <Icon size={20} aria-hidden />
        <span>
          {t.names[id]}
          <small>{t.details[id]}</small>
        </span>
        <ArrowUpRight size={16} aria-hidden />
      </a>
    );
  }
  return (
    <div className="lp" data-lilyco-theme="moji" data-mode={state.mode}>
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
      <header>
        <span>
          <Flower2 size={25} aria-hidden />
          Lilyco
        </span>
        <Preferences state={state} labels={t} />
      </header>
      <main id="content">
        <h1>Lilyco</h1>
        <p>{t.intro}</p>
        <div className="lp-search" role="search">
          <Search size={20} aria-hidden />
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
        <div role="status" className={term ? "lp-status" : "lp-hidden"}>
          {term &&
            (matches.length
              ? t.results.replace("{n}", String(matches.length))
              : t.empty)}
        </div>
        {term ? (
          <section>{matches.map(row)}</section>
        ) : (
          <>
            <div className="lp-links lp-primary">
              {[entries[3], entries[7]].map(row)}
            </div>
            <section>
              <h2>{t.apps}</h2>
              {entries.slice(0, 3).map(row)}
            </section>
            <section>
              <h2>{t.services}</h2>
              <div className="lp-links">
                {entries.filter(({ id }) => id > 3 && id !== 7).map(row)}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<Portal />);
