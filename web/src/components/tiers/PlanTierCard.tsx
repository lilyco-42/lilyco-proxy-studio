import type { ReactNode } from "react";

export interface PlanTierCardProps {
  title: string;
  badge?: string;
  description?: string;
  price: string;
  previousPrice?: string;
  period: string;
  note?: string;
  features: string[];
  featured?: boolean;
  action: ReactNode;
}

/** Render only. The host owns eligibility, amounts, confirmation and fulfillment. */
export function PlanTierCard({
  title,
  badge,
  description,
  price,
  previousPrice,
  period,
  note,
  features,
  featured = false,
  action,
}: PlanTierCardProps) {
  return (
    <article className="ly-tier" aria-label={title} data-featured={featured}>
      <div className="ly-tier-head">
        <h3>{title}</h3>
        {badge && <span>{badge}</span>}
      </div>
      {description && <p className="ly-tier-caption">{description}</p>}
      <div className="ly-tier-cost">
        <strong>{price}</strong>
        {previousPrice && <s>{previousPrice}</s>}
        <span>{period}</span>
      </div>
      {note && <p className="ly-tier-note">{note}</p>}
      <div className="ly-tier-action">{action}</div>
      {!!features.length && (
        <ul>
          {features.map((text, index) => (
            <li key={index}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 8.5 6.5 12 13 4.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function PlanTierGrid({ children }: { children: ReactNode }) {
  return (
    <div className="ly-tiers">
      <div>{children}</div>
    </div>
  );
}
