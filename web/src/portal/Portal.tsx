import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BookOpen,
  CodeXml,
  Wallet,
  Store,
  Sparkles,
  Download,
  Globe,
  Images,
  Music2,
  Route,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { resourcesCatalog } from "../lib/resources";
import { usePreferences, type PreferenceLabels } from "./preferences";
import { type IrisTone } from "./iris/IrisScene";
import { PortalLink, RouteSignal } from "./iris/RouteSignal";
import { EcosystemRibbon } from "./components/EcosystemRibbon";
import { PortalAppCard } from "./components/PortalAppCard";
import { PortalFooter } from "./components/PortalFooter";
import { PortalHeader } from "./components/PortalHeader";
import { PortalHero } from "./components/PortalHero";
import { PortalSearch } from "./components/PortalSearch";
import { PortalServiceRow } from "./components/PortalServiceRow";
import "./iris/iris.css";
import "./theme.css";
import "./portal.css";
import "./portal-motion.css";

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
  app_hosts: string[];
  app_tags: string[];
  service_tags: string[];
  ribbon_values: string[];
  ribbon_labels: string[];
  ribbon_descs: string[];
} & Record<
    | "title"
    | "intro"
    | "search"
    | "clear"
    | "empty"
    | "results"
    | "apps"
    | "directory"
    | "highlights"
    | "services"
    | "skip",
    string
  > & { names: string[]; details: string[] };

declare const __PORTAL__: Record<"zh" | "en", Copy>;

const icons = [
  BookOpen,
  Music2,
  Images,
  Route,
  Activity,
  ShieldCheck,
  Globe,
  Download,
  UserRound,
  CodeXml,
  Wallet,
  Sparkles,
  Store,
];

const destinations = [
  ...resourcesCatalog.items.map((item) => item.href),
  "/campus/",
  "/#/home",
  "/#/vpn/plans",
  "/#/nodes",
  "/#/guide",
  "/#/resources",
  "/docs",
  "/#/wallet",
  "/#/memberships",
  "/market/",
];

const appCount = resourcesCatalog.items.length + 1;
const entries = destinations.map((href, id) => ({ href, id, Icon: icons[id] }));

function Portal() {
  const state = usePreferences();
  const t = __PORTAL__[state.language];
  const [tone, setTone] = useState<IrisTone>("dusk");
  const [toneTick, setToneTick] = useState(0);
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

  function handleToneChange(nextTone: IrisTone) {
    setTone(nextTone);
    setToneTick((n) => n + 1);
  }

  const jump = (id: string) => {
    if (id === "services") setQuery("");
    requestAnimationFrame(() => {
      document.getElementById(id)?.focus({ preventScroll: true });
      document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    });
  };

  const ribbonHrefs = [
    destinations[0],
    destinations[1],
    destinations[2],
    "/#/resources",
  ];

  const ribbonItems = t.ribbon_values.map((value, i) => ({
    value,
    label: t.ribbon_labels[i] ?? "",
    desc: t.ribbon_descs[i] ?? "",
    href: ribbonHrefs[i] ?? "/#/home",
  }));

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
        <PortalHeader
          state={state}
          labels={t}
          tutorialLabel={__BOOT__[state.language].tutorial}
          apiDocsLabel={t.names[destinations.indexOf("/docs")]}
          onJump={jump}
        />
        <PortalHero
          headline={t.headline}
          intro={t.intro}
          exploreLabel={t.explore}
          subscriptionLabel={t.names[destinations.indexOf("/#/home")]}
          paletteLabel={t.palette}
          toneLabels={t.tones}
          tone={tone}
          toneTick={toneTick}
          onToneChange={handleToneChange}
          onExplore={() => jump("apps")}
        />
      </div>

      <EcosystemRibbon label={t.highlights} items={ribbonItems} />

      <main id="content" tabIndex={-1}>
        <div className="lp-tools">
          <h2 id="apps" tabIndex={-1}>
            {t.apps}
          </h2>
          <PortalSearch
            inputRef={input}
            value={query}
            placeholder={t.search}
            clearLabel={t.clear}
            onChange={setQuery}
            onClear={clear}
          />
        </div>

        <div role="status">
          {term &&
            (matches.length
              ? t.results.replace("{n}", String(matches.length))
              : t.empty)}
        </div>

        {term ? (
          <section className="lp-grid">
            {matches.map((entry, idx) => (
              <PortalAppCard
                key={entry.href}
                id={entry.id}
                href={entry.href}
                name={t.names[entry.id]}
                detail={t.details[entry.id]}
                host={entry.id < appCount ? t.app_hosts[entry.id] : undefined}
                tag={
                  entry.id < appCount
                    ? t.app_tags[entry.id]
                    : t.service_tags[entry.id - appCount]
                }
                delayMs={idx * 45}
                Icon={entry.Icon}
              />
            ))}
          </section>
        ) : (
          <>
            <section aria-labelledby="apps" className="lp-grid">
              {entries.slice(0, appCount).map((entry, idx) => (
                <PortalAppCard
                  key={entry.href}
                  id={entry.id}
                  href={entry.href}
                  name={t.names[entry.id]}
                  detail={t.details[entry.id]}
                  host={t.app_hosts[entry.id]}
                  tag={t.app_tags[entry.id]}
                  delayMs={idx * 75}
                  Icon={entry.Icon}
                />
              ))}
            </section>

            <PortalLink className="lp-how" href="/?setup=verge">
              {__BOOT__[state.language].tutorial} ↗
            </PortalLink>

            <h2 id="services" tabIndex={-1}>
              {t.services}
            </h2>
            <section aria-labelledby="services" className="lp-grid lp-services">
              {entries.slice(appCount).map((entry, idx) => (
                <PortalServiceRow
                  key={entry.href}
                  id={entry.id}
                  href={entry.href}
                  name={t.names[entry.id]}
                  detail={t.details[entry.id]}
                  tag={t.service_tags[idx]}
                  delayMs={idx * 45}
                  Icon={entry.Icon}
                />
              ))}
            </section>
          </>
        )}
      </main>

      <PortalFooter language={state.language} directory={t.directory} topLabel={t.top} onTop={() => jump("start")} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Portal />);
