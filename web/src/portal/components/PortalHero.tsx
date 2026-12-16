import type { CSSProperties } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { IrisScene, type IrisTone } from "../iris/IrisScene";
import { PortalLink } from "../iris/RouteSignal";
import { RingPulse } from "./RingPulse";
import { SparkBurst } from "./SparkBurst";

export interface PortalHeroProps {
  headline: string;
  intro: string;
  exploreLabel: string;
  subscriptionLabel: string;
  paletteLabel: string;
  toneLabels: string[];
  tone: IrisTone;
  toneTick: number;
  onToneChange: (tone: IrisTone) => void;
  onExplore: () => void;
}

const TONE_ACCENT: Record<IrisTone, string> = {
  dusk: "#ffdf94",
  tide: "#a8e1c2",
  rose: "#ffd197",
};

export function PortalHero({
  headline,
  intro,
  exploreLabel,
  subscriptionLabel,
  paletteLabel,
  toneLabels,
  tone,
  toneTick,
  onToneChange,
  onExplore,
}: PortalHeroProps) {
  const fxColor = TONE_ACCENT[tone];

  return (
    <section className="lp-hero" aria-labelledby="lp-name">
      <div className="lp-copy">
        <div className="lp-kicker">{headline}</div>
        <h1 id="lp-name">
          Lilyco<span aria-hidden>✦</span>
        </h1>
        <p>{intro}</p>
        <div className="lp-actions">
          <button
            type="button"
            className="lp-radial-cta"
            style={{ "--lp-cta-fill": "#fff2cc" } as CSSProperties}
            onClick={onExplore}
          >
            {exploreLabel}
            <ArrowDown size={18} aria-hidden />
          </button>
          <PortalLink
            href="#/home"
            className="lp-radial-cta"
            style={{ "--lp-cta-fill": "rgba(255, 246, 223, 0.16)" } as CSSProperties}
          >
            {subscriptionLabel}
            <ArrowUpRight size={18} aria-hidden />
          </PortalLink>
        </div>
      </div>

      <div className="lp-art">
        {toneTick > 0 && (
          <>
            <RingPulse key={`ring-${toneTick}`} color={fxColor} size={340} />
            <SparkBurst key={`spark-${toneTick}`} color={fxColor} size={88} />
          </>
        )}
        <IrisScene tone={tone} />
        <div className="lp-swatches" role="group" aria-label={paletteLabel}>
          {(["dusk", "tide", "rose"] as const).map((key, i) => (
            <button
              key={key}
              type="button"
              aria-label={toneLabels[i]}
              title={toneLabels[i]}
              aria-pressed={tone === key}
              onClick={() => onToneChange(key)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
