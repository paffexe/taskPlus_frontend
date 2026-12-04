"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useSession } from "@/shared/api";

/**
 * Projects an admin pinned to the sidebar, under "Loyihalar". Personal and kept in this
 * browser (the backend has no place for it yet): one list of project ids per signed-in user,
 * in the order they were pinned.
 */
export const MAX_PINNED_PROJECTS = 10;

const storageKey = (userId: number) => `taskplus:pinned-projects:${userId}`;

// Pin buttons and the sidebar read the same list: tell each other when it changes.
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Another tab of the app changed it.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readRaw(userId: number): string | null {
  try {
    return window.localStorage.getItem(storageKey(userId));
  } catch {
    return null; // Storage blocked (private mode, policy): no pins.
  }
}

/** Saved text → ids; anything malformed is dropped. */
function parse(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const ids = value.filter((id): id is number => Number.isSafeInteger(id) && id > 0);
    return [...new Set(ids)].slice(0, MAX_PINNED_PROJECTS);
  } catch {
    return [];
  }
}

function write(userId: number, ids: number[]) {
  try {
    if (ids.length > 0) window.localStorage.setItem(storageKey(userId), JSON.stringify(ids));
    else window.localStorage.removeItem(storageKey(userId));
  } catch {
    // Storage full or blocked: the pin simply doesn't stick.
  }
  listeners.forEach((listener) => listener());
}

/** The signed-in user's pinned project ids, and the ways to change them. */
export function usePinnedProjects() {
  const { user } = useSession();
  const userId = user?.id ?? null;
  // The saved text is the snapshot: a string compares by value, so renders stay stable.
  const raw = useSyncExternalStore(
    subscribe,
    () => (userId === null ? null : readRaw(userId)),
    () => null,
  );
  const ids = useMemo(() => parse(raw), [raw]);

  const update = useCallback(
    (change: (current: number[]) => number[]) => {
      if (userId === null) return;
      write(userId, change(parse(readRaw(userId))));
    },
    [userId],
  );

  const pin = useCallback(
    (id: number) =>
      update((current) =>
        current.includes(id) || current.length >= MAX_PINNED_PROJECTS ? current : [...current, id],
      ),
    [update],
  );
  const unpin = useCallback(
    (...remove: number[]) => update((current) => current.filter((id) => !remove.includes(id))),
    [update],
  );

  return {
    ids,
    isPinned: (id: number) => ids.includes(id),
    /** No room for another pin. */
    full: ids.length >= MAX_PINNED_PROJECTS,
    pin,
    unpin,
  };
}
