import { useEffect, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";
import type { PortalCopy } from "../copy";

const ACK_KEY = "lyco.cn_notice.v1";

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

  // Keep compliance dialog available on demand from the footer link without
  // blocking first-time visitors with a full-screen leave-site gate.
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
