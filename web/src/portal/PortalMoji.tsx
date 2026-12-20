import { useEffect, useRef, useState } from "react";
import {
  MojiButton,
  MojiList,
  MojiRow,
  MojiSearch,
  MojiSection,
  MojiShell,
  MojiTopbar,
} from "@lyco-team/lilyco-ui/moji";
import { ArrowUp, Moon, Search, Sparkle, Sun } from "lucide-react";
import { appCount, destinations, entries } from "./catalog";
import { portalCopy } from "./copy";
import { RouteSignal } from "./iris/RouteSignal";
import type { usePreferences } from "./preferences";
import { SiteCommands } from "./SiteCommands";
import "@lyco-team/lilyco-ui/moji.css";
import "./portal-moji.css";

type Entry = (typeof entries)[number];

// Neutral, reading-first home page modelled on moji.lilyco42.top.
export function PortalMoji({
  state,
  onStyle,
}: {
  state: ReturnType<typeof usePreferences>;
  onStyle: () => void;
}) {
  const t = portalCopy[state.language];
  const boot = __BOOT__[state.language];
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = t.title;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", state.mode === "dark" ? "#212121" : "#ffffff");
  }, [t, state.mode]);

  const term = query.trim().toLowerCase();
  const matches = entries.filter(({ id }) =>
    Object.values(portalCopy).some((copy) =>
      [copy.names[id], copy.details[id]].some((text) =>
        text.toLowerCase().includes(term),
      ),
    ),
  );

  const clear = () => {
    setQuery("");
    input.current?.focus();
  };

  const row = (entry: Entry, withMeta: boolean) => {
    const app = entry.id < appCount;
    return (
      <MojiRow
        key={entry.href}
        href={entry.href}
        data-ly-journey=""
        icon={entry.Icon}
        title={portalCopy[state.language].names[entry.id]}
        description={t.details[entry.id]}
        meta={withMeta && app ? t.app_hosts[entry.id] : undefined}
        external={entry.href.startsWith("http")}
      />
    );
  };

  const other = state.language === "zh" ? "en" : "zh";
  const otherName = state.language === "zh" ? "English" : "中文";

  return (
    <MojiShell mode={state.mode} className="lm">
      <RouteSignal loading={t.opening} slow={t.slow} />
      <a
        href="#content"
        className="lm-skip"
        onClick={(e) => {
          e.preventDefault();
          input.current?.focus();
        }}
      >
        {t.skip}
      </a>

      <MojiTopbar
        id="start"
        tabIndex={-1}
        brand={
          <a href="/" aria-label={"Lilyco · " + t.home}>
            <span className="lm-mark" aria-hidden="true">
              <Sparkle size={16} strokeWidth={2} />
            </span>
            Lilyco
          </a>
        }
        actions={
          <>
            <SiteCommands state={state} />
            <button
              type="button"
              className="moji-chip lm-chip"
              lang={other}
              onClick={() => state.chooseLanguage(other)}
              aria-label={t.switch_language}
            >
              {otherName}
            </button>
            <button
              type="button"
              className="moji-chip lm-chip lm-icon"
              onClick={() =>
                state.chooseMode(state.mode === "dark" ? "light" : "dark")
              }
              aria-label={state.mode === "dark" ? t.switch_light : t.switch_dark}
              title={state.mode === "dark" ? t.switch_light : t.switch_dark}
            >
              {state.mode === "dark" ? (
                <Sun size={15} aria-hidden />
              ) : (
                <Moon size={15} aria-hidden />
              )}
            </button>
          </>
        }
      />

      <section className="lm-hero moji-enter">
        <p className="lm-kicker">{t.kicker}</p>
        <h1 className="moji-title">{t.lead}</h1>
        <p className="moji-lead">{t.intro}</p>
        <div className="lm-actions">
          <MojiButton href={destinations[appCount]} data-ly-journey="">
            {t.names[appCount]}
          </MojiButton>
          <MojiButton variant="ghost" href="/?setup=verge" data-ly-journey="">
            {boot.tutorial}
          </MojiButton>
        </div>
      </section>

      <main id="content" tabIndex={-1} className="lm-main">
        <MojiSearch
          inputRef={input}
          value={query}
          onChange={setQuery}
          onClear={clear}
          placeholder={t.search}
          clearLabel={t.clear}
          icon={Search}
        />
        <div role="status" className="lm-status">
          {term &&
            (matches.length
              ? t.results.replace("{n}", String(matches.length))
              : t.empty)}
        </div>

        {term ? (
          <MojiList>{matches.map((entry) => row(entry, true))}</MojiList>
        ) : (
          <>
            <MojiSection
              title={t.apps}
              headingId="apps"
              action={<a href={`/apps/${state.language}/`}>{t.directory}</a>}
            >
              <MojiList>
                {entries.slice(0, appCount).map((entry) => row(entry, true))}
              </MojiList>
            </MojiSection>

            <MojiSection title={t.services} headingId="services">
              <MojiList layout="grid">
                {entries.slice(appCount).map((entry) => row(entry, false))}
              </MojiList>
            </MojiSection>
          </>
        )}
      </main>

      <hr className="moji-divider" />
      <footer className="moji-footer">
        <span>
          © Lilyco · <a href="/docs">{t.names[destinations.indexOf("/docs")]}</a>
          {" · "}
          <button type="button" className="lm-link" onClick={onStyle}>
            {t.style_night}
          </button>
        </span>
        <button
          type="button"
          className="lm-link"
          onClick={() => {
            const top = document.getElementById("start");
            top?.focus({ preventScroll: true });
            window.scrollTo({
              top: 0,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          }}
        >
          {t.top} <ArrowUp size={14} aria-hidden />
        </button>
      </footer>
    </MojiShell>
  );
}
