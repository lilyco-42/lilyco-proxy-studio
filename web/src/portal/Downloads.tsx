import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import {
  Preferences,
  usePreferences,
  type PreferenceLabels,
} from "./preferences";
import { SiteCommands } from "./SiteCommands";
import { PortalLink, RouteSignal } from "./iris/RouteSignal";
import "./iris/iris.css";
import "../vendor/lilyco-studio/studio.css";
import "./downloads.css";

type Platform = "all" | "android" | "windows" | "macos" | "linux";

export interface DownloadCatalogItem {
  id: string;
  group: "link" | "app" | "campus";
  platform: Exclude<Platform, "all">;
  arch: string;
  version: string;
  title_zh: string;
  title_en: string;
  filename: string;
  route: string;
  size: number;
  sha256: string;
  zst_size: number | null;
  gz_size: number | null;
  zst_pct: number;
  gz_pct: number;
  gdrive_url: string;
  quark_url: string;
  github_url: string;
}

export interface DownloadCatalogData {
  updated_at: string;
  folders: {
    gdrive_root: string;
    quark_root: string;
    github_link: string;
    github_app: string;
  };
  items: DownloadCatalogItem[];
}

type CopyDict = Record<
  | "title"
  | "subtitle"
  | "home"
  | "setup"
  | "badge"
  | "search"
  | "clear"
  | "all"
  | "android"
  | "windows"
  | "macos"
  | "linux"
  | "primary_dl"
  | "quark_fast_dl"
  | "gdrive_dl"
  | "quark_dl"
  | "github_dl"
  | "cn_banner_title"
  | "cn_banner_desc"
  | "folder_mirrors"
  | "folder_gdrive"
  | "folder_quark"
  | "folder_github_link"
  | "folder_github_app"
  | "copy_sha"
  | "copied"
  | "size_label"
  | "zstd_badge"
  | "gzip_badge"
  | "range_badge"
  | "test_speed"
  | "testing"
  | "latency_ok"
  | "latency_fail"
  | "empty"
  | "group_link"
  | "group_link_desc"
  | "group_app"
  | "group_app_desc"
  | "group_campus"
  | "group_campus_desc"
  | "opt_title"
  | "opt_desc"
  | "verify_title"
  | "verify_desc",
  string
>;

declare const __DOWNLOADS__: Record<"zh" | "en", CopyDict>;
declare const __DOWNLOADS_CATALOG__: DownloadCatalogData;
declare const __PORTAL__: Record<
  "zh" | "en",
  PreferenceLabels & { opening: string; slow: string }
>;

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function detectMainlandRegion(): boolean {
  if (typeof document === "undefined") return false;
  const meta = document
    .querySelector('meta[name="lyco-region"]')
    ?.getAttribute("content")
    ?.trim()
    .toUpperCase();
  if (meta === "CN") return true;
  if (meta && meta !== "ZZ") return false;
  // Cloudflare sometimes routes mainland users through foreign colos (meta
  // becomes e.g. KR/US); browser language is a reliable fallback for them.
  const langs = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  return langs.some((l) => /^zh[-_]?(?:Hans|CN|SG)?$/i.test(String(l))) || /^zh[-_]CN/i.test(String(navigator.language || ""));
}

function DownloadsCenter() {
  const pref = usePreferences();
  const labels = __PORTAL__[pref.language];
  const t = __DOWNLOADS__[pref.language];
  const catalog = __DOWNLOADS_CATALOG__;
  const isCN = useMemo(() => detectMainlandRegion(), []);

  const [platform, setPlatform] = useState<Platform>("all");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pingState, setPingState] = useState<
    { status: "idle" | "testing" | "ok" | "fail"; ms?: number; enc?: string }
  >({ status: "idle" });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.items.filter((item) => {
      if (platform !== "all" && item.platform !== platform) return false;
      if (!q) return true;
      return (
        item.filename.toLowerCase().includes(q) ||
        item.title_zh.toLowerCase().includes(q) ||
        item.title_en.toLowerCase().includes(q) ||
        item.arch.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q)
      );
    });
  }, [catalog.items, platform, query]);

  const groups: Array<{
    key: "link" | "app" | "campus";
    title: string;
    desc: string;
  }> = [
    { key: "link", title: t.group_link, desc: t.group_link_desc },
    { key: "app", title: t.group_app, desc: t.group_app_desc },
    { key: "campus", title: t.group_campus, desc: t.group_campus_desc },
  ];

  const tabs: Array<[Platform, string]> = [
    ["all", t.all],
    ["android", t.android],
    ["windows", t.windows],
    ["macos", t.macos],
    ["linux", t.linux],
  ];

  async function copySha(item: DownloadCatalogItem) {
    try {
      await navigator.clipboard.writeText(item.sha256);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 1800);
    } catch {
      /* ignore clipboard denial */
    }
  }

  async function runSpeedTest() {
    setPingState({ status: "testing" });
    const start = performance.now();
    try {
      const res = await fetch("/downloads/manifest.json", {
        method: "GET",
        cache: "no-store",
      });
      const ms = Math.round(performance.now() - start);
      const enc = res.headers.get("x-lilyco-encoding") || "zstd/gzip";
      if (!res.ok) throw new Error("bad status");
      setPingState({ status: "ok", ms, enc });
    } catch {
      setPingState({ status: "fail" });
    }
  }

  return (
    <main className="dl-page" data-lilyco-theme="studio" data-mode={pref.mode}>
      <RouteSignal loading={labels.opening} slow={labels.slow} />
      <div className="dl-wrap">
        <nav className="dl-nav">
          <div className="dl-nav-left">
            <PortalLink href="/">← Lilyco · {t.home}</PortalLink>
            <PortalLink href="/setup/">{t.setup} ↗</PortalLink>
          </div>
          <SiteCommands state={pref} />
          <Preferences state={pref} labels={labels} />
        </nav>

        <section className="dl-hero">
          <span className="dl-badge">
            <ShieldCheck size={14} aria-hidden />
            <span>{t.badge}</span>
          </span>
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>

          <div className="dl-folders">
            <span className="dl-folders-label">{t.folder_mirrors}</span>
            <div className="dl-folder-row">
              {catalog.folders.quark_root && (
                <a
                  className={isCN ? "dl-pill-link dl-pill-primary" : "dl-pill-link"}
                  href={catalog.folders.quark_root}
                  target="_blank"
                  rel="noreferrer"
                >
                  <HardDrive size={14} aria-hidden />
                  <span>{t.folder_quark}</span>
                  <ExternalLink size={12} aria-hidden />
                </a>
              )}
              {catalog.folders.gdrive_root && (
                <a
                  className="dl-pill-link"
                  href={catalog.folders.gdrive_root}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Cloud size={14} aria-hidden />
                  <span>{t.folder_gdrive}</span>
                  <ExternalLink size={12} aria-hidden />
                </a>
              )}
              <a
                className="dl-pill-link"
                href={catalog.folders.github_link}
                target="_blank"
                rel="noreferrer"
              >
                <span>{t.folder_github_link}</span>
                <ExternalLink size={12} aria-hidden />
              </a>
              <a
                className="dl-pill-link"
                href={catalog.folders.github_app}
                target="_blank"
                rel="noreferrer"
              >
                <span>{t.folder_github_app}</span>
                <ExternalLink size={12} aria-hidden />
              </a>
              <button
                type="button"
                className="dl-pill-btn"
                onClick={runSpeedTest}
              >
                <Gauge size={14} aria-hidden />
                <span>
                  {pingState.status === "testing"
                    ? t.testing
                    : pingState.status === "ok"
                      ? `${t.latency_ok}: ${pingState.ms} ms (${pingState.enc})`
                      : pingState.status === "fail"
                        ? t.latency_fail
                        : t.test_speed}
                </span>
              </button>
            </div>
          </div>
        </section>

        {isCN && (
          <section className="dl-cn-banner" role="note">
            <strong>{t.cn_banner_title}</strong>
            <p>{t.cn_banner_desc}</p>
          </section>
        )}

        <section className="dl-controls">
          <div className="dl-tabs" role="group" aria-label={t.all}>
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="dl-tab"
                aria-pressed={platform === key}
                onClick={() => setPlatform(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="dl-search-wrap">
            <input
              type="search"
              className="dl-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
            />
            {query && (
              <button
                type="button"
                className="dl-search-clear"
                aria-label={t.clear}
                onClick={() => setQuery("")}
              >
                ×
              </button>
            )}
          </div>
        </section>

        {isCN && (
          <section className="dl-cn-banner" role="note">
            <strong>{t.cn_banner_title}</strong>
            <p>{t.cn_banner_desc}</p>
          </section>
        )}

        {filtered.length === 0 ? (
          <div className="dl-empty">{t.empty}</div>
        ) : (
          groups.map((grp) => {
            const list = filtered.filter((i) => i.group === grp.key);
            if (list.length === 0) return null;
            return (
              <section key={grp.key} className="dl-group">
                <div className="dl-group-head">
                  <h2>{grp.title}</h2>
                  <p>{grp.desc}</p>
                </div>
                <div className="dl-grid">
                  {list.map((item) => (
                    <article key={item.id} className="dl-card">
                      <div className="dl-card-top">
                        <div>
                          <h3 className="dl-card-title">
                            {pref.language === "zh"
                              ? item.title_zh
                              : item.title_en}
                          </h3>
                          <p className="dl-card-file">{item.filename}</p>
                        </div>
                        <span className="dl-arch-tag">
                          {item.arch} · {item.version}
                        </span>
                      </div>

                      <div className="dl-meta">
                        <span>
                          {t.size_label}: {formatBytes(item.size)}
                        </span>
                        {item.zst_size != null && (
                          <span className="dl-chip dl-chip-opt">
                            {t.zstd_badge}
                            {item.zst_pct}% ({formatBytes(item.zst_size)})
                          </span>
                        )}
                        {item.gz_size != null && (
                          <span className="dl-chip">
                            {t.gzip_badge}
                            {item.gz_pct}%
                          </span>
                        )}
                        <span className="dl-chip">{t.range_badge}</span>
                      </div>

                      <div className="dl-actions">
                        {isCN && item.quark_url && (
                          <a
                            className="dl-btn-primary"
                            href={item.quark_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <HardDrive size={14} aria-hidden />
                            <span>{t.quark_fast_dl}</span>
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
                        {item.route && (
                          <a
                            className={isCN && item.quark_url ? "dl-btn-mirror" : "dl-btn-primary"}
                            href={item.route}
                          >
                            <Download size={14} aria-hidden />
                            <span>{t.primary_dl}</span>
                          </a>
                        )}
                        {!isCN && item.quark_url && (
                          <a
                            className={!item.route ? "dl-btn-primary" : "dl-btn-mirror"}
                            href={item.quark_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span>{t.quark_dl}</span>
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
                        {item.gdrive_url && (
                          <a
                            className="dl-btn-mirror"
                            href={item.gdrive_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span>{t.gdrive_dl}</span>
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
                        {item.github_url && (
                          <a
                            className="dl-btn-mirror"
                            href={item.github_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span>{t.github_dl}</span>
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
                      </div>

                      <div className="dl-sha-row">
                        <span>
                          {item.sha256.slice(0, 16)}…{item.sha256.slice(-8)}
                        </span>
                        <button
                          type="button"
                          className="dl-sha-btn"
                          onClick={() => copySha(item)}
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check size={12} aria-hidden /> {t.copied}
                            </>
                          ) : (
                            <>
                              <Copy size={12} aria-hidden /> {t.copy_sha}
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })
        )}

        <section className="dl-notes">
          <div className="dl-note">
            <h3>{t.opt_title}</h3>
            <p>{t.opt_desc}</p>
          </div>
          <div className="dl-note">
            <h3>{t.verify_title}</h3>
            <p>{t.verify_desc}</p>
          </div>
        </section>

        {isCN && (
          <section className="dl-cn-banner" role="note">
            <strong>{t.cn_banner_title}</strong>
            <p>{t.cn_banner_desc}</p>
          </section>
        )}
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<DownloadsCenter />);
