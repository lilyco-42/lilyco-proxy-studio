import { SiteCommands } from "../SiteCommands";
import { Orbit } from "lucide-react";
import { PortalLink } from "../iris/RouteSignal";
import { Preferences, type PreferenceLabels } from "../preferences";
import type { usePreferences } from "../preferences";

export interface PortalHeaderProps {
  state: ReturnType<typeof usePreferences>;
  labels: PreferenceLabels & {
    title: string;
    home: string;
    apps: string;
    services: string;
  };
  tutorialLabel: string;
  apiDocsLabel: string;
  onJump: (id: string) => void;
}

export function PortalHeader({
  state,
  labels,
  tutorialLabel,
  apiDocsLabel,
  onJump,
}: PortalHeaderProps) {
  return (
    <header id="start" tabIndex={-1}>
      <a className="lp-logo" href="/" aria-label={"Lilyco · " + labels.home}>
        <Orbit aria-hidden size={30} /> Lilyco
      </a>
      <nav aria-label={labels.title}>
        <button type="button" onClick={() => onJump("apps")}>
          {labels.apps}
        </button>
        <button type="button" onClick={() => onJump("services")}>
          {labels.services}
        </button>
        <PortalLink href="/?setup=verge">{tutorialLabel}</PortalLink>
        <PortalLink href="/docs">{apiDocsLabel}</PortalLink>
      </nav>
      <SiteCommands state={state} />
      <Preferences state={state} labels={labels} />
    </header>
  );
}
