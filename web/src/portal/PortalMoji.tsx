import { useEffect, useMemo, useRef, useState } from "react";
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
import { CommunityGroupCard } from "../components/CommunityGroupCard";
import { portalCopy } from "./copy";
import { RouteSignal } from "./iris/RouteSignal";
import { detectMainlandRegion, resolveDownloadTarget } from "./mirrors";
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
  const isCN = useMemo(() => detectMainlandRegion(), []);
  const dlLinkAndroid = resolveDownloadTarget("/downloads/lilyco-link-android.apk", isCN);
  const dlAppAndroid = resolveDownloadTarget("/downloads/lilyco42-app-android.apk", isCN);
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

  const aiStoryItem = {
    key: "ai-story",
    href: "https://draw.lilyco42.top/?tab=story",
    Icon: BookOpen,
    title: state.language === "en" ? "AI Story Theater" : "AI 交互小说剧场",
    description:
      state.language === "en"
        ? "Interactive visual novel & Chub/SillyTavern character cards. Claim 60–120 free daily bonus points."
        : "内置 6 大沉浸剧本 + 导入 Chub/SillyTavern 角色卡，每日登录抽领 60–120 体验点畅玩并配图。",
    tag: state.language === "en" ? "Daily 60–120" : "每日领 60–120 点",
    host: "draw.lilyco42.top",
    tone: "amber" as StudioAppCardTone,
    external: true,
    category: "creative" as const,
    searchCorpus: "ai 交互小说 角色卡 chub sillytavern story theater 每日体验点 draw.lilyco42.top",
  };

  const toolsHubItem = {
    key: "tools-hub",
    href: "/hub/",
    Icon: Layers,
    title: state.language === "en" ? "Creative Hub & 15 Tools" : "创意广场 · 15合1工具 & 小游戏",
    description:
      state.language === "en"
        ? "All-in-one hub: 15 free browser tools (Tier List, Bili Cover, QR, JSON, Crop), 3 offline games & LLM API plaza."
        : "一站聚合 15 款免费实用工具（从夯到拉/B站封面/九宫格/二维码/JSON）、3 款离线小游戏与大模型 API 广场。",
    tag: state.language === "en" ? "100% Free" : "免登录全免费",
    host: "lilyco42.top/hub",
    tone: "green" as StudioAppCardTone,
    external: false,
    category: "creative" as const,
    searchCorpus: "创意广场 hub 从夯到拉 排行榜 tier list b站封面 小红书封面 图片压缩 webp 九宫格 二维码 小游戏 2048 节奏方格 大模型 api tools games llm",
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

  const creativeItems = [aiStoryItem, aiDrawItem, toolsHubItem];
  const allApps = [...appItems, ...creativeItems];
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
      ? creativeItems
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
        {creativeItems.map((item) => (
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
          href="/downloads/"
          icon={Download}
          label={t.dl_center_title}
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href={dlLinkAndroid.href}
          external={dlLinkAndroid.external}
          icon={Zap}
          label={t.link_dl_android_title}
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href={dlAppAndroid.href}
          external={dlAppAndroid.external}
          icon={Smartphone}
          label={t.app_dl_card_android_title}
          onClick={() => setDrawerOpen(false)}
        />
      </StudioNavGroup>
    </>
  );

  const railFooter = (
    <>
      <StudioNavItem
        href="/guides/"
        icon={BookOpen}
        label={t.guides_hub_cta}
        onClick={() => setDrawerOpen(false)}
      />
      <StudioNavItem
        href={`/apps/${state.language}/`}
        icon={PanelsTopLeft}
        label={t.directory}
        onClick={() => setDrawerOpen(false)}
      />
    </>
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
          <ShieldAlert size={14} aria-hidden className="lm-cn-bar-icon" />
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

      <section className="lyco-studio-hero lm-hero">
        <p className="lyco-studio-kicker">
          <Sparkle size={13} aria-hidden />
          <span>{t.kicker}</span>
        </p>
        <h1 className="lyco-studio-headline">{t.lead}</h1>
        <p className="lyco-studio-lead">{t.intro}</p>
        <div className="lm-hero-actions">
          <StudioButton href="/#/vpn/plans?plan=trial_3d" data-ly-journey="">
            {t.hero_ai_cta}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="/ai/"
            data-ly-journey=""
          >
            {state.language === "zh" ? "国内免代理 AI 对话+绘图" : "Direct AI Chat & Draw"}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="/#/vpn/plans"
            data-ly-journey=""
          >
            {state.language === "zh" ? "查看 8 折套餐" : "All Plans (20% Off)"}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="https://moji.lilyco42.top/"
            data-ly-journey=""
          >
            {t.names[0]}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="https://music.lilyco42.top/"
            data-ly-journey=""
          >
            {t.names[1]}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href={dlAppAndroid.href}
            target={dlAppAndroid.external ? "_blank" : undefined}
            rel={dlAppAndroid.external ? "noreferrer" : undefined}
            icon={Smartphone}
          >
            {t.app_dl_btn}
          </StudioButton>
          <StudioButton
            href="/hub/"
            icon={Sparkles}
          >
            {state.language === "en" ? "Creative Hub · Free 60–120 pts" : "🎁 创意广场 · 领 60–120 体验点"}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="/tools/"
            icon={Layers}
          >
            {state.language === "en" ? "15 Free Tools & Games" : "🧰 15合1 免费工具 & 小游戏"}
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

      <section className="lm-needs" aria-labelledby="needs-heading">
        <div className="lm-needs-head">
          <h2 id="needs-heading" className="lm-needs-title">
            {t.need_section}
          </h2>
          <p className="lm-needs-subtitle">
            {t.need_subtitle}{" · "}
            <a className="lm-need-guide" href="/guides/">
              {t.guides_hub_cta}
            </a>
            {" · "}
            <a className="lm-need-guide" href="/docs">
              {t.openapi_cta}
            </a>
          </p>
        </div>
        <div className="lm-needs-grid">
          {(
            [
              {
                primaryHref: "/#/vpn/plans?plan=trial_3d",
                secondaryHref: "/#/vpn/plans",
                guideHref: "/guides/ai-proxy/",
                external: false,
              },
              {
                primaryHref: "https://moji.lilyco42.top/",
                secondaryHref: "/#/apps",
                guideHref: "/guides/moji-manga/",
                external: true,
              },
              {
                primaryHref: "https://music.lilyco42.top/app/",
                secondaryHref: "/downloads/",
                guideHref: "/guides/lyco-music/",
                external: true,
              },
              {
                primaryHref: "https://draw.lilyco42.top/",
                secondaryHref: "/#/wallet",
                guideHref: "/guides/ai-studio/",
                external: true,
              },
            ] as const
          ).map((item, idx) => (
            <article key={idx} className={"lm-need-card" + (idx === 0 ? " is-featured" : "")}>
              <span className="lm-need-badge">{t.need_badges[idx]}</span>
              <h3 className="lm-need-title">{t.need_titles[idx]}</h3>
              <p className="lm-need-desc">{t.need_descs[idx]}</p>
              <div className="lm-need-actions">
                <StudioButton
                  href={item.primaryHref}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noreferrer" : undefined}
                  variant={idx === 0 ? undefined : "tonal"}
                  data-ly-journey=""
                >
                  {t.need_primary_ctas[idx]}
                </StudioButton>
                <StudioButton
                  variant="ghost"
                  href={item.secondaryHref}
                  data-ly-journey=""
                >
                  {t.need_secondary_ctas[idx]}
                </StudioButton>
              </div>
              <a className="lm-need-guide" href={item.guideHref}>
                {t.need_guide_cta}
              </a>
            </article>
          ))}
        </div>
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
            href={dlAppAndroid.href}
            target={dlAppAndroid.external ? "_blank" : undefined}
            rel={dlAppAndroid.external ? "noreferrer" : undefined}
            icon={Download}
          >
            {t.app_dl_android}
          </StudioButton>
          <StudioButton
            variant="tonal"
            href="/downloads/"
            icon={Laptop}
          >
            {t.app_dl_desktop}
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
                href={dlLinkAndroid.href}
                target={dlLinkAndroid.external ? "_blank" : undefined}
                rel={dlLinkAndroid.external ? "noreferrer" : undefined}
                icon={Zap}
              >
                {t.link_dl_btn}
              </StudioButton>
              <StudioButton
                variant="tonal"
                href={dlAppAndroid.href}
                target={dlAppAndroid.external ? "_blank" : undefined}
                rel={dlAppAndroid.external ? "noreferrer" : undefined}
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
            count={1}
            columns="auto"
            action={
              <a
                className="lyco-studio-section-action"
                href="/downloads/"
              >
                {t.dl_center_cta}
              </a>
            }
          >
            <StudioAppCard
              href="/downloads/"
              icon={Download}
              title={t.dl_center_title}
              description={t.dl_center_desc}
              tag={t.dl_center_tag}
              tone="green"
            />
          </StudioGallery>
        </>
      )}

      <CommunityGroupCard />

      <footer className="lm-footer">
        <span className="lm-footer-links">
          <span>© Lilyco ·</span>{" "}
          <a href="/guides/">{t.guides_hub_cta}</a>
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
