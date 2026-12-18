import { ArrowUp } from "lucide-react";

export interface PortalFooterProps {
  topLabel: string;
  language: "zh" | "en";
  directory: string;
  onTop: () => void;
}

export function PortalFooter({
  topLabel,
  onTop,
  language,
  directory,
}: PortalFooterProps) {
  return (
    <footer>
      <span>
        © Lilyco · <a href={`/apps/${language}/`}>{directory}</a>
      </span>
      <button type="button" onClick={onTop}>
        {topLabel} <ArrowUp size={16} aria-hidden />
      </button>
    </footer>
  );
}
