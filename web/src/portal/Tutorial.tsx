import { SiteCommands } from "./SiteCommands";
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Preferences,
  usePreferences,
  type PreferenceLabels,
} from "./preferences";
import { PortalLink, RouteSignal } from "./iris/RouteSignal";
import { detectMainlandRegion, resolveDownloadTarget } from "./mirrors";
import "./iris/iris.css";
import "../vendor/lilyco-studio/studio.css";
import "./tutorial.css";

type Copy = Record<
  | "home"
  | "title"
  | "intro"
  | "status"
  | "plans"
  | "guide"
  | "next"
  | "back"
  | "again"
  | "privacy"
  | "official"
  | "demo"
  | "switch"
  | "devices"
  | "example"
  | "link_badge"
  | "link_title"
  | "link_desc"
  | "link_android"
  | "link_windows"
  | "link_all"
  | "manual_divider",
  string
> &
  Record<
    "notes" | "headings" | "paths" | "actions" | "done" | "labels" | "link_steps",
    string[]
  >;
declare const __TUTORIAL__: Record<"zh" | "en", Copy>;
declare const __PORTAL__: Record<
  "zh" | "en",
  PreferenceLabels & { opening: string; slow: string }
>;
const flows = [
  [0, 1, 2, 3, 4],
  [5, 3, 4],
  [6, 5, 3, 4],
];
function Demo({ id, t }: { id: number; t: Copy }) {
  const [done, change] = useState(false);
  const l = t.labels;
  const page = [0, 0, 1, 2, 3, 1, 0][id];
  return (
    <figure className="tutorial-demo">
      <figcaption>{t.demo}</figcaption>
      <div className="tutorial-window" aria-hidden="true">
        <b>{page === 0 ? "Lilyco" : "Clash Verge Rev"}</b>
        <div>
          {(page === 0 ? [0, 15] : [3, 2, 1]).map((i) => (
            <span key={i} data-here={i === page}>
              {l[i]}
            </span>
          ))}
        </div>
        <section>
          {[0, 1, 6].includes(id) && (
            <>
              <strong>{id === 6 && !done ? l[8] : l[9]}</strong>
              <code>https://example.invalid/sub/•••</code>
              <em>{id === 6 ? l[15] : l[14]}</em>
            </>
          )}
          {id === 2 && (
            <>
              <span>{l[5]}</span>
              <code>https://example.invalid/sub/•••</code>
              <em>{l[12]}</em>
            </>
          )}
          {(id === 5 || (id === 2 && done)) && (
            <strong>
              {t.example}　{done ? "✓ " + l[13] : "↻ " + l[11]}
            </strong>
          )}
          {id === 3 && (
            <>
              <strong>
                {l[7]} · {l[6]}
              </strong>
              <em>
                {done ? "✓ " : ""}
                {l[10]}
              </em>
            </>
          )}
          {id === 4 && (
            <>
              <strong>{l[4]}</strong>
              <span className="tutorial-power" data-on={done} />
            </>
          )}
        </section>
      </div>
      <button aria-pressed={done} onClick={() => change(!done)}>
        {done ? "✓ " + t.done[id] : t.actions[id]}
      </button>
    </figure>
  );
}
function Tutorial() {
  const pref = usePreferences();
  const labels = __PORTAL__[pref.language];
  const t = __TUTORIAL__[pref.language];
  const isCN = useMemo(() => detectMainlandRegion(), []);
  const dlLinkAndroid = resolveDownloadTarget("/downloads/lilyco-link-android.apk", isCN);
  const dlLinkWin = resolveDownloadTarget("/downloads/lilyco-link-windows-setup.exe", isCN);
  const [path, setPath] = useState(new URLSearchParams(location.search).get("case") === "paused" ? 1 : 0),
    [pos, go] = useState(0);
  const flow = flows[path],
    id = flow[pos],
    last = pos === flow.length - 1;
  const move = (i: number) => {
    go(i);
    requestAnimationFrame(() =>
      document.getElementById("step-heading")?.focus(),
    );
  };
  return (
    <main className="tutorial" data-lilyco-theme="studio" data-mode={pref.mode}>
      <RouteSignal loading={labels.opening} slow={labels.slow} />
      <div className="tutorial-wrap">
        <nav>
          <PortalLink href="/">← Lilyco · {t.home}</PortalLink>
          <SiteCommands state={pref} />
          <Preferences state={pref} labels={labels} />
        </nav>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <section className="tutorial-link-hero" aria-label={t.link_title}>
          <span className="tutorial-link-badge">{t.link_badge}</span>
          <h2>{t.link_title}</h2>
          <p>{t.link_desc}</p>
          <ol className="tutorial-link-steps">
            {t.link_steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <div className="tutorial-options">
            <a
              className="tutorial-link-cta"
              href={dlLinkAndroid.href}
              target={dlLinkAndroid.external ? "_blank" : undefined}
              rel={dlLinkAndroid.external ? "noreferrer" : undefined}
            >
              {t.link_android}
            </a>
            <a
              className="tutorial-link-btn"
              href={dlLinkWin.href}
              target={dlLinkWin.external ? "_blank" : undefined}
              rel={dlLinkWin.external ? "noreferrer" : undefined}
            >
              {t.link_windows}
            </a>
            <a
              className="tutorial-link-btn"
              href="https://github.com/Lyco-team/lilyco-link/releases/latest"
              rel="noreferrer"
              target="_blank"
            >
              {t.link_all} ↗
            </a>
          </div>
        </section>
        <p className="tutorial-divider">{t.manual_divider}</p>
        <div className="tutorial-options" role="group" aria-label={t.switch}>
          {t.paths.map((label, i) => (
            <button
              key={i}
              aria-pressed={path === i}
              onClick={() => {
                setPath(i);
                go(0);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <article>
          <div>
            <progress
              value={pos + 1}
              max={flow.length}
              aria-label={t.headings[id]}
            />
            <h2 id="step-heading" tabIndex={-1} aria-live="polite">
              <small>
                {pos + 1} / {flow.length}
              </small>{" "}
              {t.headings[id]}
            </h2>
            <p>{t.notes[id]}</p>
            <div className="tutorial-options">
              <PortalLink href="/#/home">{t.status} ↗</PortalLink>
              {[0, 6].includes(id) ? (
                <PortalLink href="/#/vpn/plans">{t.plans} ↗</PortalLink>
              ) : (
                <PortalLink href="/#/guide">{t.guide} ↗</PortalLink>
              )}
            </div>
          </div>
          <Demo key={id} id={id} t={t} />
          <div className="tutorial-options tutorial-controls">
            <button disabled={!pos} onClick={() => move(pos - 1)}>
              ← {t.back}
            </button>
            <button onClick={() => move(last ? 0 : pos + 1)}>
              {last ? t.again : t.next} →
            </button>
          </div>
        </article>
        <aside>{t.privacy}</aside>
        <p>{t.devices}</p>
        <div className="tutorial-options">
          <PortalLink href="/#/guide">{t.guide} ↗</PortalLink>
          <a
            href="https://github.com/clash-verge-rev/clash-verge-rev/releases/latest"
            rel="noreferrer"
            target="_blank"
          >
            {t.official} ↗
          </a>
        </div>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Tutorial />);
