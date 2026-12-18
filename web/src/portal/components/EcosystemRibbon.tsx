import type { CSSProperties } from "react";
import { PortalLink } from "../iris/RouteSignal";

export interface EcosystemStatItem {
  value: string;
  label: string;
  desc: string;
  href: string;
}

export interface EcosystemRibbonProps {
  items: EcosystemStatItem[];
  label: string;
}

export function EcosystemRibbon({ items, label }: EcosystemRibbonProps) {
  return (
    <section className="lp-ribbon" aria-label={label}>
      {items.map((item, idx) => (
        <PortalLink
          key={item.href + idx}
          href={item.href}
          className="lp-ribbon-item lp-stagger-in"
          style={{ "--lp-delay": `${idx * 70}ms` } as CSSProperties}
          referrerPolicy="no-referrer"
        >
          <span className="lp-ribbon-val">{item.value}</span>
          <span className="lp-ribbon-label">{item.label}</span>
          <span className="lp-ribbon-desc">{item.desc}</span>
        </PortalLink>
      ))}
    </section>
  );
}
