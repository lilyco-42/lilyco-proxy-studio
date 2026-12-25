import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  Download,
  Laptop,
  Layers,
  Megaphone,
  Moon,
  PanelsTopLeft,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkle,
  Sparkles,
  Sun,
  UserCheck,
  Wallet,
  Zap,
} from "lucide-react";
import { appCount, destinations, entries } from "./catalog";
import { CnRegionNotice } from "./components/CnRegionNotice";
import { portalCopy } from "./copy";
import { RouteSignal } from "./iris/RouteSignal";
import type { usePreferences } from "./preferences";
import { SiteCommands } from "./SiteCommands";
import {
  LiveRegion,
  StudioAppCard,
  StudioButton,
  StudioChip,
  StudioChipStrip,
  StudioComposer,
  StudioGallery,
  StudioNavGroup,
  StudioNavItem,
  StudioShell,
  useAnnouncer,
  type StudioAppCardTone,
} from "../vendor/lilyco-studio";
import "../vendor/lilyco-studio/studio.css";
import "./portal-moji.css";

type FilterCategory = "all" | "apps" | "creative" | "services";

const APP_TONES: StudioAppCardTone[] = ["blue", "purple", "green", "amber"];

// Google AI Studio (/apps) inspired workspace home page for lilyco42.top.
export function PortalMoji({
  state,
}: {
  state: ReturnType<typeof usePreferences>;
}) {
  const t = portalCopy[state.language];
  const boot = __BOOT__[state.language];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategory>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cnWarnOpen, setCnWarnOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const announcer = useAnnouncer();

  useEffect(() => {
    document.title = t.title;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", state.mode === "dark" ? "#191919" : "#fcfcfc");
  }, [t, state.mode]);

  const aiDrawItem = {
    key: "ai-draw",
    href: "https://draw.lilyco42.top/",
    Icon: Sparkles,
    title: t.ai_draw_name,
    description: t.ai_draw_desc,
    tag: t.ai_draw_tag,
    host: t.ai_draw_host,
    tone: "purple" as StudioAppCardTone,
    external: true,
    category: "creative" as const,
    searchCorpus: [
      portalCopy.zh.ai_draw_name,
      portalCopy.zh.ai_draw_desc,
      portalCopy.zh.ai_draw_host,
      portalCopy.en.ai_draw_name,
      portalCopy.en.ai_draw_desc,
      portalCopy.en.ai_draw_host,
    ]
      .join(" ")
      .toLowerCase(),
  };

  const appItems = entries.slice(0, appCount).map((entry, idx) => ({
    key: entry.href,
    href: entry.href,
    Icon: entry.Icon,
    title: t.names[entry.id],
    description: t.details[entry.id],
    tag: t.app_tags[idx] ?? t.app_hosts[idx],
    host: t.app_hosts[idx],
    tone: APP_TONES[idx % APP_TONES.length],
    external: entry.href.startsWith("http"),
    category: "apps" as const,
    searchCorpus: Object.values(portalCopy)
      .flatMap((copy) => [
        copy.names[entry.id],
        copy.details[entry.id],
        copy.app_hosts[idx] ?? "",
        copy.app_tags[idx] ?? "",
      ])
      .join(" ")
      .toLowerCase(),
  }));

  const serviceItems = entries.slice(appCount).map((entry, idx) => ({
    key: entry.href,
    href: entry.href,
    Icon: entry.Icon,
    title: t.names[entry.id],
    description: t.details[entry.id],
    tag: t.service_tags[idx],
    host: undefined,
    tone: "neutral" as StudioAppCardTone,
    external: entry.href.startsWith("http"),
    category: "services" as const,
    searchCorpus: Object.values(portalCopy)
      .flatMap((copy) => [
        copy.names[entry.id],
        copy.details[entry.id],
        copy.service_tags[idx] ?? "",
      ])
      .join(" ")
      .toLowerCase(),
  }));

  const allApps = [...appItems, aiDrawItem];
  const allItems = [...allApps, ...serviceItems];

  const term = query.trim().toLowerCase();
  const filteredSearch = term
    ? allItems.filter((item) => item.searchCorpus.includes(term))
    : [];

  const clear = () => {
    setQuery("");
    input.current?.focus();
  };

  const selectCategory = (next: FilterCategory, label: string) => {
    setCategory(next);
    announcer.announce(label, "polite");
  };

  const other = state.language === "zh" ? "en" : "zh";
  const otherName = state.language === "zh" ? t.en : t.zh;

  const showApps =
    category === "all" || category === "apps" || category === "creative";
  const visibleApps =
    category === "creative"
      ? [aiDrawItem]
      : category === "apps"
        ? appItems
        : allApps;
  const showServices = category === "all" || category === "services";

  const brand = (
    <a
      href="/"
      className="lm-brand"
      aria-label={"Lilyco · " + t.home}
      onClick={() => setDrawerOpen(false)}
    >
      <span className="lm-mark" aria-hidden="true">
        <Sparkle size={15} strokeWidth={2.1} />
      </span>
      <span className="lm-brand-name">Lilyco</span>
    </a>
  );

  const rail = (
    <>
      <StudioNavGroup title={t.apps}>
        {appItems.map((item) => (
          <StudioNavItem
            key={item.key}
            href={item.href}
            icon={item.Icon}
            label={item.title}
            external={item.external}
            data-ly-journey=""
            onClick={() => setDrawerOpen(false)}
          />
        ))}
      </StudioNavGroup>

      <StudioNavGroup title={t.nav_create}>
        <StudioNavItem
          href={aiDrawItem.href}
          icon={aiDrawItem.Icon}
          label={aiDrawItem.title}
          external
          data-ly-journey=""
          onClick={() => setDrawerOpen(false)}
        />
      </StudioNavGroup>

      <StudioNavGroup title={t.services}>
        {serviceItems.map((item) => (
          <StudioNavItem
            key={item.key}
            href={item.href}
            icon={item.Icon}
            label={item.title}
            external={item.external}
            data-ly-journey=""
            onClick={() => setDrawerOpen(false)}
          />
        ))}
      </StudioNavGroup>
      <StudioNavGroup title={t.app_dl_section}>
        <StudioNavItem
          href="/downloads/lilyco-link-android.apk"
          icon={Zap}
          label={t.link_dl_android_title}
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="/downloads/lilyco-link-windows-setup.exe"
          icon={Laptop}
          label={t.link_dl_desktop_title}
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="/downloads/lilyco42-app-android.apk"
          icon={Smartphone}
          label={t.app_dl_card_android_title}
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="https://github.com/Lyco-team/lilyco42-app/releases/latest"
          icon={Laptop}
          label={t.app_dl_card_desktop_title}
          external
          onClick={() => setDrawerOpen(false)}
        />
      </StudioNavGroup>
    </>
  );

  const railFooter = (
    <StudioNavItem
      href={`/apps/${state.language}/`}
      icon={PanelsTopLeft}
      label={t.directory}
      onClick={() => setDrawerOpen(false)}
    />
  );

  return (
    <StudioShell
      mode={state.mode}
      className="lm"
      mainId="content"
      brand={brand}
      rail={rail}
      railFooter={railFooter}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      labels={{
        openNav: t.open_nav,
        closeNav: t.close_nav,
        collapseRail: t.collapse_nav,
        expandRail: t.expand_nav,
        primaryNav: t.nav_workspace,
        skipToMain: t.skip,
        clearSearch: t.clear,
      }}
      topbarTitle={
        <span id="start" tabIndex={-1} className="lm-topbar-title">
          <span className="lm-topbar-brand-mobile">{brand}</span>
          <span className="lm-topbar-crumb">{t.nav_workspace}</span>
        </span>
      }
      topbarActions={
        <>
          <SiteCommands state={state} />
          <button
            type="button"
            className="lm-tool-pill"
            lang={other}
            onClick={() => {
              state.chooseLanguage(other);
              announcer.announce(t.switch_language, "polite");
            }}
            aria-label={t.switch_language}
          >
            {otherName}
          </button>
          <button
            type="button"
            className="lyco-studio-icon-btn lm-theme-btn"
            onClick={() => {
              const next = state.mode === "dark" ? "light" : "dark";
              state.chooseMode(next);
              announcer.announce(
                next === "dark" ? t.switch_dark : t.switch_light,
                "polite",
              );
            }}
            aria-label={state.mode === "dark" ? t.switch_light : t.switch_dark}
            title={state.mode === "dark" ? t.switch_light : t.switch_dark}
          >
            {state.mode === "dark" ? (
              <Sun size={16} aria-hidden />
            ) : (
              <Moon size={16} aria-hidden />
            )}
          </button>
        </>
      }
    >
      <RouteSignal loading={t.opening} slow={t.slow} />
      <LiveRegion polite={announcer.polite} assertive={announcer.assertive} />
      <CnRegionNotice
        t={t}
        open={cnWarnOpen}
        onOpenChange={setCnWarnOpen}
        onAnnounce={(msg) => announcer.announce(msg, "polite")}
      />

      <section
        className="lm-cn-bar"
        role="region"
        aria-label={t.cn_warn_badge}
      >
        <div className="lm-cn-bar-text">
          <ShieldAlert size={16} aria-hidden className="lm-cn-bar-icon" />
          <span>{t.cn_warn_bar}</span>
        </div>
        <button
          type="button"
          className="lm-cn-bar-btn"
          onClick={() => setCnWarnOpen(true)}
        >
          {t.cn_warn_bar_btn}
        </button>
      </section>

      <section className="lm-notice" role="region" aria-label={t.app_notice_badge}>
        <div className="lm-notice-main">
          <span className="lm-notice-badge">
            <Megaphone size={13} aria-hidden />
            <span>{t.app_notice_badge}</span>
          </span>
          <strong className="lm-notice-title">{t.app_notice_title}</strong>
          <p className="lm-notice-body">{t.app_notice_body}</p>
        </div>
        <div className="lm-notice-actions">
          <StudioButton
            href="/downloads/lilyco42-app-android.apk"
            icon={Download}
          >
            {t.app_dl_android}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="https://github.com/Lyco-team/lilyco42-app/releases/latest"
            icon={Laptop}
          >
            {t.app_dl_desktop}
          </StudioButton>
        </div>
      </section>

      <section className="lyco-studio-hero lm-hero">
        <p className="lyco-studio-kicker">
          <Sparkle size={13} aria-hidden />
          <span>{t.kicker}</span>
        </p>
        <h1 className="lyco-studio-headline">{t.lead}</h1>
        <p className="lyco-studio-lead">{t.intro}</p>
        <div className="lm-hero-actions">
          <StudioButton href={destinations[appCount]} data-ly-journey="">
            {t.names[appCount]}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="https://draw.lilyco42.top/"
            icon={Sparkles}
            data-ly-journey=""
          >
            {t.ai_draw_name}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="/downloads/lilyco42-app-android.apk"
            icon={Smartphone}
          >
            {t.app_dl_btn}
          </StudioButton>
          <StudioButton
            variant="ghost"
            href="/setup/"
            data-ly-journey=""
          >
            {boot.tutorial}
          </StudioButton>
        </div>
      </section>

      <section
        className="lm-guide"
        aria-labelledby="quickstart-heading"
      >
        <div className="lm-guide-head">
          <h2 id="quickstart-heading" className="lm-guide-title">
            {t.guide_section}
          </h2>
          <p className="lm-guide-sub">{t.guide_subtitle}</p>
        </div>
        <ol className="lm-guide-grid">
          <li className="lm-guide-card">
            <span className="lm-guide-step">{t.guide_step_badges[0]}</span>
            <h3 className="lm-guide-card-title">{t.guide_step_titles[0]}</h3>
            <p className="lm-guide-card-desc">{t.guide_step_descs[0]}</p>
            <div className="lm-guide-actions">
              <StudioButton href="/account/" icon={UserCheck} data-ly-journey="">
                {t.guide_step1_cta}
              </StudioButton>
            </div>
          </li>
          <li className="lm-guide-card">
            <span className="lm-guide-step">{t.guide_step_badges[1]}</span>
            <h3 className="lm-guide-card-title">{t.guide_step_titles[1]}</h3>
            <p className="lm-guide-card-desc">{t.guide_step_descs[1]}</p>
            <div className="lm-guide-actions">
              <StudioButton
                href="/downloads/lilyco-link-android.apk"
                icon={Zap}
              >
                {t.link_dl_btn}
              </StudioButton>
              <StudioButton
                variant="tonal"
                href="/downloads/lilyco42-app-android.apk"
                icon={Download}
              >
                {t.guide_step2_cta}
              </StudioButton>
            </div>
          </li>
          <li className="lm-guide-card">
            <span className="lm-guide-step">{t.guide_step_badges[2]}</span>
            <h3 className="lm-guide-card-title">{t.guide_step_titles[2]}</h3>
            <p className="lm-guide-card-desc">{t.guide_step_descs[2]}</p>
            <div className="lm-guide-actions">
              <StudioButton href="/setup/" icon={BookOpen} data-ly-journey="">
                {t.guide_step3_cta}
              </StudioButton>
              <StudioButton
                variant="tonal"
                href="/account/#/wallet"
                icon={Wallet}
                data-ly-journey=""
              >
                {t.guide_step3_alt}
              </StudioButton>
            </div>
          </li>
        </ol>
      </section>

      <section className="lm-controls" aria-label={t.search}>
        <StudioComposer
          inputRef={input}
          value={query}
          onChange={setQuery}
          onClear={clear}
          placeholder={t.search}
          clearLabel={t.clear}
          icon={Search}
        />

        {!term && (
          <StudioChipStrip role="group" aria-label={t.nav_workspace}>
            <StudioChip
              icon={Layers}
              active={category === "all"}
              onClick={() => selectCategory("all", t.filter_all)}
            >
              {t.filter_all}
            </StudioChip>
            <StudioChip
              active={category === "apps"}
              onClick={() => selectCategory("apps", t.filter_apps)}
            >
              {t.filter_apps}
            </StudioChip>
            <StudioChip
              icon={Sparkles}
              active={category === "creative"}
              onClick={() => selectCategory("creative", t.filter_creative)}
            >
              {t.filter_creative}
            </StudioChip>
            <StudioChip
              active={category === "services"}
              onClick={() => selectCategory("services", t.filter_services)}
            >
              {t.filter_services}
            </StudioChip>
          </StudioChipStrip>
        )}

        <div role="status" className="lm-status">
          {term &&
            (filteredSearch.length
              ? t.results.replace("{n}", String(filteredSearch.length))
              : t.empty)}
        </div>
      </section>

      {term ? (
        filteredSearch.length > 0 && (
          <StudioGallery
            title={t.results.replace("{n}", String(filteredSearch.length))}
            headingId="search-results"
            columns="3"
          >
            {filteredSearch.map((item) => (
              <StudioAppCard
                key={item.key}
                href={item.href}
                data-ly-journey=""
                icon={item.Icon}
                title={item.title}
                description={item.description}
                tag={item.tag}
                tone={item.tone}
                external={item.external}
              />
            ))}
          </StudioGallery>
        )
      ) : (
        <>
          {showApps && (
            <StudioGallery
              title={category === "creative" ? t.nav_create : t.apps}
              headingId="apps"
              count={visibleApps.length}
              columns="auto"
              action={
                <a
                  className="lyco-studio-section-action"
                  href={`/apps/${state.language}/`}
                >
                  {t.directory}
                </a>
              }
            >
              {visibleApps.map((item) => (
                <StudioAppCard
                  key={item.key}
                  href={item.href}
                  data-ly-journey=""
                  icon={item.Icon}
                  title={item.title}
                  description={item.description}
                  tag={item.tag}
                  meta={item.host}
                  tone={item.tone}
                  external={item.external}
                />
              ))}
            </StudioGallery>
          )}

          {showServices && (
            <StudioGallery
              title={t.services}
              headingId="services"
              count={serviceItems.length}
              surface="plain"
              columns="3"
            >
              {serviceItems.map((item) => (
                <StudioAppCard
                  key={item.key}
                  href={item.href}
                  data-ly-journey=""
                  icon={item.Icon}
                  title={item.title}
                  description={item.description}
                  tag={item.tag}
                  variant="compact"
                  external={item.external}
                />
              ))}
            </StudioGallery>
          )}
          <StudioGallery
            title={t.app_dl_section}
            headingId="downloads"
            count={4}
            columns="auto"
            action={
              <a
                className="lyco-studio-section-action"
                href="https://github.com/Lyco-team/lilyco-link/releases/latest"
                target="_blank"
                rel="noreferrer"
              >
                {t.app_dl_all}
              </a>
            }
          >
            <StudioAppCard
              href="/downloads/lilyco-link-android.apk"
              icon={Zap}
              title={t.link_dl_android_title}
              description={t.link_dl_android_desc}
              tag={t.link_dl_android_tag}
              tone="green"
            />
            <StudioAppCard
              href="/downloads/lilyco-link-windows-setup.exe"
              icon={Laptop}
              title={t.link_dl_desktop_title}
              description={t.link_dl_desktop_desc}
              tag={t.link_dl_desktop_tag}
              tone="purple"
            />
            <StudioAppCard
              href="/downloads/lilyco42-app-android.apk"
              icon={Smartphone}
              title={t.app_dl_card_android_title}
              description={t.app_dl_card_android_desc}
              tag={t.app_dl_card_android_tag}
              tone="amber"
            />
            <StudioAppCard
              href="https://github.com/Lyco-team/lilyco42-app/releases/latest"
              icon={Laptop}
              title={t.app_dl_card_desktop_title}
              description={t.app_dl_card_desktop_desc}
              tag={t.app_dl_card_desktop_tag}
              tone="blue"
              external
            />
          </StudioGallery>
        </>
      )}

      <footer className="lm-footer">
        <span className="lm-footer-links">
          <span>© Lilyco ·</span>{" "}
          <a href="/docs">{t.names[destinations.indexOf("/docs")]}</a>
          <button
            type="button"
            className="lm-link"
            onClick={() => setCnWarnOpen(true)}
          >
            {t.cn_warn_footer_link}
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
          <span>{t.top}</span>
          <ArrowUp size={14} aria-hidden />
        </button>
      </footer>
    </StudioShell>
  );
}
