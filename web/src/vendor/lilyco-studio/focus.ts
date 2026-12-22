export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable]:not([contenteditable='false'])",
].join(", ");

/** Return keyboard-focusable descendants inside `root`, skipping hidden elements. */
export function getFocusableElements(root: ParentNode | null): HTMLElement[] {
  if (!root) return [];
  const candidates = Array.from(
    root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  return candidates.filter(
    (el) => !el.hasAttribute("inert") && el.getAttribute("aria-hidden") !== "true",
  );
}

/** Trap Tab / Shift+Tab cycling within `root` when a modal container handles keydown. */
export function trapFocusKeydown(
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "preventDefault">,
  root: ParentNode | null,
): boolean {
  if (event.key !== "Tab" || !root) return false;
  const items = getFocusableElements(root);
  if (!items.length) return false;
  const first = items[0]!;
  const last = items[items.length - 1]!;
  const active =
    typeof document !== "undefined" ? document.activeElement : null;
  if (event.shiftKey && (active === first || !root.contains(active))) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && (active === last || !root.contains(active))) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

/** Safely restore focus to a previously active element if it is still connected to the DOM. */
export function restoreFocus(element: Element | null | undefined): boolean {
  if (!element || !(element instanceof HTMLElement)) return false;
  if (!element.isConnected) return false;
  element.focus();
  return true;
}
