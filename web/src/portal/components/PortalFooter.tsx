import { ArrowUp } from "lucide-react";

export interface PortalFooterProps {
  topLabel: string;
  onTop: () => void;
}

export function PortalFooter({ topLabel, onTop }: PortalFooterProps) {
  return (
    <footer>
      <span>© Lilyco · moji · music · cutout · studio</span>
      <button type="button" onClick={onTop}>
        {topLabel} <ArrowUp size={16} aria-hidden />
      </button>
    </footer>
  );
}
