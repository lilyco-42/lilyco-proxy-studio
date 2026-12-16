import type { CSSProperties, ComponentType } from "react";
import { ArrowUpRight } from "lucide-react";
import { PortalLink } from "../iris/RouteSignal";

export interface PortalServiceRowProps {
  id: number;
  href: string;
  name: string;
  detail: string;
  tag?: string;
  delayMs?: number;
  Icon: ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;
}

export function PortalServiceRow({
  id,
  href,
  name,
  detail,
  tag,
  delayMs = 0,
  Icon,
}: PortalServiceRowProps) {
  return (
    <PortalLink
      href={href}
      data-app={id}
      className="lp-service-row lp-stagger-in"
      style={{ "--lp-delay": `${delayMs}ms` } as CSSProperties}
      referrerPolicy="no-referrer"
    >
      <span className="lp-symbol">
        <Icon size={22} strokeWidth={1.7} aria-hidden />
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: "block", fontWeight: 650, fontSize: 16 }}>{name}</span>
        <small style={{ display: "block", fontSize: 13.5, color: "var(--muted)", marginTop: 3 }}>
          {detail}
        </small>
      </span>
      {tag && <span className="lp-service-tag">{tag}</span>}
      <ArrowUpRight size={18} className="lp-card-arrow" aria-hidden />
    </PortalLink>
  );
}
