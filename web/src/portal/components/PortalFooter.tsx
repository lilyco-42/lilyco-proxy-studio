import { ArrowUp } from "lucide-react";

export interface PortalFooterProps {
  topLabel: string;
  language: "zh" | "en";
  directory: string;
  onTop: () => void;
  styleLabel?: string;
  onStyle?: () => void;
}

export function PortalFooter({
  topLabel,
  onTop,
  language,
  directory,
  styleLabel,
  onStyle,
}: PortalFooterProps) {
  return (
    <footer>
      <span>
        © Lilyco · <a href={`/apps/${language}/`}>{directory}</a>
        {styleLabel && onStyle && (
          <>
            {" · "}
            <button type="button" className="lp-style" onClick={onStyle}>
              {styleLabel}
            </button>
          </>
        )}
      </span>
      <button type="button" onClick={onTop}>
        {topLabel} <ArrowUp size={16} aria-hidden />
      </button>
    </footer>
  );
}
