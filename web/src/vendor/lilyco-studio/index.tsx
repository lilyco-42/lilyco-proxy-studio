// Mirror of @lyco-team/lilyco-ui@0.9.0 src/studio/index.tsx until v0.9.0 is published to npm.
import {
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { restoreFocus, trapFocusKeydown } from "./focus";

export { LiveRegion, useAnnouncer, type LiveAnnouncement, type LivePoliteness } from "./LiveRegion";

type IconType = ComponentType<{
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export type StudioA11yLabels = {
  openNav: string;
  closeNav: string;
  collapseRail: string;
  expandRail: string;
  primaryNav: string;
  skipToMain: string;
  clearSearch?: string;
};

const DEFAULT_LABELS: StudioA11yLabels = {
  openNav: "打开导航菜单",
  closeNav: "关闭导航菜单",
  collapseRail: "收起侧边栏",
  expandRail: "展开侧边栏",
  primaryNav: "主导航",
  skipToMain: "跳到主要内容",
  clearSearch: "清空搜索",
};

export type StudioShellProps = HTMLAttributes<HTMLDivElement> & {
  mode?: "light" | "dark";
  dir?: "ltr" | "rtl" | "auto";
  brand?: ReactNode;
  rail?: ReactNode;
  railFooter?: ReactNode;
  topbarTitle?: ReactNode;
  topbarActions?: ReactNode;
  width?: "narrow" | "default" | "full";
  mainId?: string;
  labels?: Partial<StudioA11yLabels>;
  collapsibleRail?: boolean;
  defaultCollapsed?: boolean;
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
};

export function StudioShell({
  mode,
  dir,
  brand,
  rail,
  railFooter,
  topbarTitle,
  topbarActions,
  width = "default",
  mainId = "studio-main",
  labels,
  collapsibleRail = true,
  defaultCollapsed = false,
  drawerOpen: controlledDrawerOpen,
  onDrawerOpenChange,
  className,
  children,
  ...rest
}: StudioShellProps) {
  const copy: StudioA11yLabels = { ...DEFAULT_LABELS, ...labels };
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [uncontrolledDrawer, setUncontrolledDrawer] = useState(false);
  const isDrawerOpen = controlledDrawerOpen ?? uncontrolledDrawer;
  const drawerPanelRef = useRef<HTMLElement>(null);
  const triggerFocusRef = useRef<Element | null>(null);

  const setDrawerOpen = (next: boolean) => {
    if (next && typeof document !== "undefined") {
      triggerFocusRef.current = document.activeElement;
    }
    if (controlledDrawerOpen === undefined) {
      setUncontrolledDrawer(next);
    }
    onDrawerOpenChange?.(next);
    if (!next) {
      restoreFocus(triggerFocusRef.current);
    }
  };

  useEffect(() => {
    if (!isDrawerOpen) return;
    const panel = drawerPanelRef.current;
    if (panel) {
      const focusTarget = panel.querySelector<HTMLElement>(
        "button, a[href], input, [tabindex]:not([tabindex='-1'])",
      );
      focusTarget?.focus();
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (panel) {
        trapFocusKeydown(event, panel);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen]);

  const hasRail = Boolean(rail || brand || railFooter);

  return (
    <div
      {...rest}
      data-lilyco-theme="studio"
      data-mode={mode}
      data-has-rail={hasRail ? "true" : "false"}
      data-rail-collapsed={collapsed ? "true" : "false"}
      dir={dir}
      className={cx("lyco-studio-shell", className)}
    >
      <a
        href={`#${mainId}`}
        className="lc-skip-link"
        onClick={(e) => {
          const target = document.getElementById(mainId);
          if (target) {
            e.preventDefault();
            target.focus({ preventScroll: false });
          }
        }}
      >
        {copy.skipToMain}
      </a>

      {hasRail && (
        <aside className="lyco-studio-rail" aria-label={copy.primaryNav}>
          <div className="lyco-studio-rail-head">
            {!collapsed && brand}
            {collapsibleRail && (
              <button
                type="button"
                className="lyco-studio-icon-btn"
                aria-label={collapsed ? copy.expandRail : copy.collapseRail}
                aria-expanded={!collapsed}
                title={collapsed ? copy.expandRail : copy.collapseRail}
                onClick={() => setCollapsed((v) => !v)}
              >
                {collapsed ? (
                  <PanelLeftOpen size={18} aria-hidden />
                ) : (
                  <PanelLeftClose size={18} aria-hidden />
                )}
              </button>
            )}
          </div>
          {rail && (
            <nav className="lyco-studio-rail-body" aria-label={copy.primaryNav}>
              {rail}
            </nav>
          )}
          {railFooter && !collapsed && (
            <div className="lyco-studio-rail-foot">{railFooter}</div>
          )}
        </aside>
      )}

      {hasRail && isDrawerOpen && (
        <div
          className="lyco-studio-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside
            ref={drawerPanelRef}
            className="lyco-studio-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label={copy.primaryNav}
          >
            <div className="lyco-studio-rail-head">
              {brand}
              <button
                type="button"
                className="lyco-studio-icon-btn"
                aria-label={copy.closeNav}
                onClick={() => setDrawerOpen(false)}
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            {rail && (
              <nav className="lyco-studio-rail-body" aria-label={copy.primaryNav}>
                {rail}
              </nav>
            )}
            {railFooter && (
              <div className="lyco-studio-rail-foot">{railFooter}</div>
            )}
          </aside>
        </div>
      )}

      <div className="lyco-studio-workspace">
        {(topbarTitle || topbarActions || hasRail) && (
          <header className="lyco-studio-topbar">
            <div className="lyco-studio-topbar-start">
              {hasRail && (
                <button
                  type="button"
                  className="lyco-studio-icon-btn lyco-studio-mobile-trigger"
                  aria-label={copy.openNav}
                  aria-expanded={isDrawerOpen}
                  onClick={() => setDrawerOpen(true)}
                >
                  <Menu size={18} aria-hidden />
                </button>
              )}
              {typeof topbarTitle === "string" ? (
                <span className="lyco-studio-topbar-title">{topbarTitle}</span>
              ) : (
                topbarTitle
              )}
            </div>
            {topbarActions && (
              <div className="lyco-studio-topbar-end">{topbarActions}</div>
            )}
          </header>
        )}

        <main
          id={mainId}
          tabIndex={-1}
          data-width={width}
          className="lyco-studio-main"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export function StudioNavGroup({
  title,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { title?: ReactNode }) {
  return (
    <div {...rest} className={cx("lyco-studio-nav-group", className)}>
      {title && <div className="lyco-studio-nav-heading">{title}</div>}
      {children}
    </div>
  );
}

export type StudioNavItemProps = {
  label: ReactNode;
  icon?: IconType;
  badge?: ReactNode;
  active?: boolean;
  external?: boolean;
  href?: string;
  onClick?: () => void;
  title?: string;
  className?: string;
  target?: string;
  rel?: string;
  "aria-label"?: string;
  "data-ly-journey"?: string;
};

export function StudioNavItem({
  label,
  icon: Icon,
  badge,
  active,
  external,
  href,
  onClick,
  title,
  className,
  target,
  rel,
  "aria-label": ariaLabel,
  "data-ly-journey": journey,
}: StudioNavItemProps) {
  const computedTitle =
    title ?? (typeof label === "string" ? label : undefined);
  const content = (
    <>
      {Icon && (
        <span className="lyco-studio-nav-icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.75} aria-hidden />
        </span>
      )}
      <span className="lyco-studio-nav-label">{label}</span>
      {badge !== undefined && badge !== null && badge !== 0 && (
        <span className="lyco-studio-nav-badge">{badge}</span>
      )}
      {external && (
        <span className="lyco-studio-nav-ext" aria-hidden="true">
          ↗
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        title={computedTitle}
        aria-label={ariaLabel}
        aria-current={active ? "page" : undefined}
        data-active={active ? "true" : undefined}
        data-ly-journey={journey}
        className={cx("lyco-studio-nav-item", className)}
        onClick={onClick}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      title={computedTitle}
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : undefined}
      className={cx("lyco-studio-nav-item", className)}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

export function StudioComposer({
  value,
  onChange,
  onClear,
  placeholder,
  label,
  clearLabel = "Clear",
  icon: Icon,
  trailing,
  inputRef,
  className,
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder: string;
  label?: string;
  clearLabel?: string;
  icon?: IconType;
  trailing?: ReactNode;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
  id?: string;
}) {
  return (
    <div className={cx("lyco-studio-composer", className)} role="search">
      {Icon && (
        <span className="lyco-studio-composer-icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.75} aria-hidden />
        </span>
      )}
      <input
        id={id}
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !e.nativeEvent.isComposing && value) {
            e.preventDefault();
            onClear ? onClear() : onChange("");
          }
        }}
      />
      {value && (
        <button
          type="button"
          className="lyco-studio-composer-clear"
          aria-label={clearLabel}
          onClick={() => (onClear ? onClear() : onChange(""))}
        >
          <X size={16} aria-hidden />
        </button>
      )}
      {trailing}
    </div>
  );
}

export function StudioChipStrip({
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx("lyco-studio-chips", className)} />;
}

export function StudioChip({
  active,
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  icon?: IconType;
}) {
  return (
    <button
      type="button"
      {...rest}
      aria-pressed={active}
      data-active={active ? "true" : undefined}
      className={cx("lyco-studio-chip", className)}
    >
      {Icon && <Icon size={15} strokeWidth={1.75} aria-hidden />}
      <span>{children}</span>
    </button>
  );
}

export function StudioGallery({
  title,
  headingId,
  count,
  action,
  surface = "container",
  columns = "auto",
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLElement> & {
  title: ReactNode;
  headingId?: string;
  count?: number;
  action?: ReactNode;
  surface?: "container" | "plain";
  columns?: "auto" | "2" | "3" | "4";
}) {
  return (
    <section
      {...rest}
      aria-labelledby={headingId}
      data-surface={surface}
      className={cx("lyco-studio-gallery", className)}
    >
      <div className="lyco-studio-section-head">
        <div className="lyco-studio-section-title-wrap">
          <h2
            id={headingId}
            tabIndex={headingId ? -1 : undefined}
            className="lyco-studio-section-title"
          >
            {title}
          </h2>
          {count !== undefined && (
            <span className="lyco-studio-section-count">{count}</span>
          )}
        </div>
        {action}
      </div>
      <div className="lyco-studio-grid" data-columns={columns}>
        {children}
      </div>
    </section>
  );
}

export type StudioAppCardTone = "neutral" | "blue" | "green" | "amber" | "purple";

export function StudioAppCard({
  title,
  description,
  tag,
  meta,
  icon: Icon,
  tone = "neutral",
  variant = "card",
  external,
  className,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  tag?: ReactNode;
  meta?: ReactNode;
  icon?: IconType;
  tone?: StudioAppCardTone;
  variant?: "card" | "compact";
  external?: boolean;
}) {
  if (variant === "compact") {
    return (
      <a
        {...rest}
        data-tone={tone}
        data-variant="compact"
        className={cx("lyco-studio-card", className)}
      >
        {Icon && (
          <span className="lyco-studio-card-icon" aria-hidden="true">
            <Icon size={20} strokeWidth={1.7} aria-hidden />
          </span>
        )}
        <span className="lyco-studio-card-body">
          <span className="lyco-studio-card-title">{title}</span>
          {description && (
            <span className="lyco-studio-card-desc">{description}</span>
          )}
        </span>
        {tag && <span className="lyco-studio-card-tag">{tag}</span>}
        <span className="lyco-studio-card-go" aria-hidden="true">
          {external ? "↗" : "›"}
        </span>
      </a>
    );
  }

  return (
    <a
      {...rest}
      data-tone={tone}
      data-variant="card"
      className={cx("lyco-studio-card", className)}
    >
      <div className="lyco-studio-card-top">
        {Icon && (
          <span className="lyco-studio-card-icon" aria-hidden="true">
            <Icon size={20} strokeWidth={1.7} aria-hidden />
          </span>
        )}
        <span className="lyco-studio-card-go" aria-hidden="true">
          {external ? "↗" : "›"}
        </span>
      </div>
      <div className="lyco-studio-card-body">
        <span className="lyco-studio-card-title">{title}</span>
        {description && (
          <span className="lyco-studio-card-desc">{description}</span>
        )}
      </div>
      {(tag || meta) && (
        <div className="lyco-studio-card-foot">
          {tag && <span className="lyco-studio-card-tag">{tag}</span>}
          {!tag && meta && <span className="lyco-studio-card-tag">{meta}</span>}
        </div>
      )}
    </a>
  );
}

export function StudioButton({
  variant = "primary",
  icon: Icon,
  className,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: "primary" | "tonal" | "ghost";
  icon?: IconType;
}) {
  return (
    <a
      {...rest}
      className={cx("lyco-studio-btn", `lyco-studio-btn-${variant}`, className)}
    >
      {Icon && <Icon size={17} strokeWidth={1.8} aria-hidden />}
      <span>{children}</span>
    </a>
  );
}
