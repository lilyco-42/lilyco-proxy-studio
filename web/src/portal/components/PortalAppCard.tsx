import type { CSSProperties, ComponentType } from "react";
import { ArrowUpRight } from "lucide-react";
import { PortalLink } from "../iris/RouteSignal";

export interface PortalAppCardProps {
  id: number;
  href: string;
  name: string;
  detail: string;
  host?: string;
  tag?: string;
  delayMs?: number;
  Icon: ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;
}

/**
 * Information-rich single-purpose App Card with Cowardly Witch viewfinder hover brackets,
 * subdomain host indicator, feature pill, and smooth arrow glide.
 */
export function PortalAppCard({
  id,
  href,
  name,
  detail,
  host,
  tag,
  delayMs = 0,
  Icon,
}: PortalAppCardProps) {
  return (
    <PortalLink
      href={href}
      data-app={id}
      className="lp-card-rich lp-stagger-in"
      style={{ "--lp-delay": `${delayMs}ms` } as CSSProperties}
      referrerPolicy="no-referrer"
    >
      <div className="lp-card-top">
        <span className="lp-symbol">
          <Icon size={24} strokeWidth={1.7} aria-hidden />
        </span>
        <ArrowUpRight size={19} className="lp-card-arrow" aria-hidden />
      </div>

      <div>
        <div className="lp-card-title">{name}</div>
        <p className="lp-card-desc">{detail}</p>
      </div>

      {(host || tag) && (
        <div className="lp-card-meta">
          {host && <span className="lp-card-host">{host}</span>}
          {tag && <span className="lp-card-tag">{tag}</span>}
        </div>
      )}
    </PortalLink>
  );
}
