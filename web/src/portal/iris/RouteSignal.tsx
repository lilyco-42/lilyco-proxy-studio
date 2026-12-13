import { useEffect, useState } from "react";
import type { AnchorHTMLAttributes } from "react";

export function PortalLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} data-ly-journey="" />;
}

export function RouteSignal({
  loading,
  slow,
}: {
  loading: string;
  slow: string;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "slow">("idle");
  useEffect(() => {
    let timer: number, limit: number;
    const reset = () => {
      clearTimeout(timer);
      clearTimeout(limit);
      setStatus("idle");
    };
    const start = (e: MouseEvent) => {
      const link =
        e.target instanceof Element
          ? e.target.closest<HTMLAnchorElement>("a[data-ly-journey]")
          : null;
      if (
        !link ||
        !link.href ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self") ||
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        !/^https?:$/.test(link.protocol) ||
        link.href === location.href
      )
        return;
      reset();
      setStatus("loading");
      timer = window.setTimeout(() => setStatus("slow"), 4000);
      limit = window.setTimeout(reset, 16000);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") reset();
    };
    window.addEventListener("click", start);
    window.addEventListener("keydown", escape);
    window.addEventListener("pageshow", reset);
    window.addEventListener("popstate", reset);
    return () => {
      clearTimeout(timer);
      clearTimeout(limit);
      window.removeEventListener("click", start);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("popstate", reset);
    };
  }, []);
  return (
    <div
      className="ly-route"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {status !== "idle" && (
        <>
          <div className="ly-trail" />
          <span>{status === "slow" ? slow : loading}</span>
        </>
      )}
    </div>
  );
}
