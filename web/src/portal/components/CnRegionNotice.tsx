import { useEffect, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";
import type { PortalCopy } from "../copy";

const ACK_KEY = "lyco.cn_notice.v1";

function detectMainlandChina(): boolean {
  try {
    const meta = document
      .querySelector('meta[name="lyco-region"]')
      ?.getAttribute("content")
      ?.trim()
      .toUpperCase();
    if (meta === "CN") return true;
    if (meta && meta !== "ZZ" && /^[A-Z]{2}$/.test(meta)) return false;
  } catch {
    /* ignore */
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (
      tz === "Asia/Shanghai" ||
      tz === "Asia/Chongqing" ||
      tz === "Asia/Harbin" ||
      tz === "Asia/Urumqi"
    ) {
      return true;
    }
    const lang = (navigator.language || "").toLowerCase();
    if (lang === "zh-cn" || lang === "zh-hans" || lang === "zh-hans-cn") {
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

function hasAcknowledged(): boolean {
  try {
    return localStorage.getItem(ACK_KEY) === "1";
  } catch {
    return false;
  }
}

export function CnRegionNotice({
  t,
  open,
  onOpenChange,
  onAnnounce,
}: {
  t: PortalCopy;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onAnnounce: (msg: string) => void;
}) {
  const [left, setLeft] = useState(false);
  const acceptBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (detectMainlandChina() && !hasAcknowledged()) {
      onOpenChange(true);
    }
  }, [onOpenChange]);

  useEffect(() => {
    if (open) {
      acceptBtn.current?.focus();
    }
  }, [open]);

  const accept = () => {
    try {
      localStorage.setItem(ACK_KEY, "1");
    } catch {
      /* ignore */
    }
    setLeft(false);
    onOpenChange(false);
    onAnnounce(t.cn_warn_accept);
  };

  const leave = () => {
    setLeft(true);
    try {
      window.location.replace("about:blank");
    } catch {
      /* keep fallback screen */
    }
  };

  if (!open && !left) return null;

  return (
    <div
      className="lm-cn-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cn-warn-heading"
    >
      <div className="lm-cn-dialog">
        <div className="lm-cn-head">
          <span className="lm-cn-badge">
            <ShieldAlert size={14} aria-hidden />
            <span>{t.cn_warn_badge}</span>
          </span>
          <h2 id="cn-warn-heading" className="lm-cn-title">
            {t.cn_warn_title}
          </h2>
          <p className="lm-cn-sub">{t.cn_warn_subtitle}</p>
        </div>

        {left ? (
          <p className="lm-cn-left">{t.cn_warn_left_msg}</p>
        ) : (
          <>
            <ol className="lm-cn-list">
              {t.cn_warn_items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ol>
            <div className="lm-cn-actions">
              <button
                ref={acceptBtn}
                type="button"
                className="lm-cn-accept"
                onClick={accept}
              >
                {t.cn_warn_accept}
              </button>
              <button type="button" className="lm-cn-leave" onClick={leave}>
                {t.cn_warn_leave}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
