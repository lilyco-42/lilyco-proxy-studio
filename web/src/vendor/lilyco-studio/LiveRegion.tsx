import { useCallback, useEffect, useRef, useState } from "react";

export type LivePoliteness = "polite" | "assertive";

export interface LiveAnnouncement {
  polite: string;
  assertive: string;
}

/**
 * Manages screen-reader announcements with automatic reset so identical
 * consecutive messages are still announced by AT (NVDA / VoiceOver / TalkBack).
 */
export function useAnnouncer() {
  const [polite, setPolite] = useState("");
  const [assertive, setAssertive] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const announce = useCallback(
    (message: string, politeness: LivePoliteness = "polite") => {
      const trimmed = message.trim();
      if (!trimmed) return;
      const setter = politeness === "assertive" ? setAssertive : setPolite;
      setter("");
      if (typeof window === "undefined") {
        setter(trimmed);
        return;
      }
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setter(trimmed);
        timerRef.current = null;
      }, 24);
    },
    [],
  );

  const clear = useCallback(() => {
    setPolite("");
    setAssertive("");
  }, []);

  return { polite, assertive, announce, clear };
}

/** Visually hidden dual ARIA live region (polite + assertive). */
export function LiveRegion({ polite, assertive }: LiveAnnouncement) {
  return (
    <>
      <div
        className="lc-sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {polite}
      </div>
      <div
        className="lc-sr-only"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      >
        {assertive}
      </div>
    </>
  );
}
