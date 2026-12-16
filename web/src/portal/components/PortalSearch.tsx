import type { RefObject } from "react";
import { Search, X } from "lucide-react";

export interface PortalSearchProps {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  placeholder: string;
  clearLabel: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

export function PortalSearch({
  inputRef,
  value,
  placeholder,
  clearLabel,
  onChange,
  onClear,
}: PortalSearchProps) {
  return (
    <div className="lp-search" role="search">
      <Search size={18} aria-hidden />
      <input
        ref={inputRef}
        type="text"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (!e.nativeEvent.isComposing && e.key === "Escape") onClear();
        }}
      />
      {value && (
        <button type="button" aria-label={clearLabel} onClick={onClear}>
          <X size={18} />
        </button>
      )}
    </div>
  );
}
