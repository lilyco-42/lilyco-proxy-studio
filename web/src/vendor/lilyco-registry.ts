import { useEffect, useSyncExternalStore } from "react";

/** Create one instance per app (per request for SSR). Keep IDs stable and non-sensitive. */
export function createCommandRegistry<T extends { id: string }>(initial: readonly T[] = []) {
  const entries = new Map<string, T>();
  const listeners = new Set<() => void>();
  let snapshot: readonly T[] = [];
  function publish() {
    snapshot = Object.freeze(Array.from(entries.values()));
    listeners.forEach((notify) => notify());
  }
  function register(item: T) {
    const id = item.id;
    if (!id.trim() || id !== id.trim() || entries.has(id)) {
      throw new Error("Invalid or duplicate command ID: " + id);
    }
    entries.set(id, item);
    publish();
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      entries.delete(id);
      publish();
    };
  }
  initial.forEach(register);
  const getSnapshot = () => snapshot;
  function subscribe(notify: () => void) {
    listeners.add(notify);
    return () => { listeners.delete(notify); };
  }
  function useCommands(visible?: (item: T) => boolean): readonly T[] {
    const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    return visible ? items.filter(visible) : items;
  }
  /** Pass a stable node (module constant or useMemo). */
  function useCommand(item: T | null) {
    useEffect(() => item ? register(item) : undefined, [item]);
  }
  return { register, getSnapshot, subscribe, useCommands, useCommand };
}
