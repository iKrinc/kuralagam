"use client";

import { useSyncExternalStore } from "react";
import type { Parser } from "@/lib/zod-mini";

/**
 * A tiny external store backed by localStorage (CLAUDE.md §10): every read is Zod-parsed and
 * size-capped, every access is wrapped in try/catch, and when storage is blocked or corrupt the
 * store silently works in memory. Changes in other tabs are picked up via the `storage` event.
 */
export type PersistentStore<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => boolean;
  subscribe: (listener: () => void) => () => void;
  /** False after a write failed (blocked storage or quota): callers may show a quiet notice. */
  isPersisting: () => boolean;
};

const PREFIX = "kuralagam:";

function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(PREFIX + key, value);
    return true;
  } catch {
    return false;
  }
}

export function createPersistentStore<T>(
  key: string,
  schema: Parser<T>,
  fallback: T,
  maxBytes = 64 * 1024,
): PersistentStore<T> {
  let value: T = fallback;
  let loaded = false;
  let persisting = true;
  const listeners = new Set<() => void>();

  const parse = (raw: string | null): T => {
    if (raw === null || raw.length > maxBytes) return fallback;
    try {
      const result = schema.safeParse(JSON.parse(raw));
      return result.success ? result.data : fallback;
    } catch {
      return fallback;
    }
  };

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    value = parse(safeRead(key));
    window.addEventListener("storage", (event) => {
      if (event.key !== PREFIX + key) return;
      value = parse(event.newValue);
      listeners.forEach((l) => l());
    });
  };

  return {
    get: () => {
      load();
      return value;
    },
    set: (next) => {
      load();
      const resolved = typeof next === "function" ? (next as (prev: T) => T)(value) : next;
      const checked = schema.safeParse(resolved);
      if (!checked.success) return false;
      value = checked.data;
      const raw = JSON.stringify(value);
      persisting = raw.length <= maxBytes && safeWrite(key, raw);
      listeners.forEach((l) => l());
      return persisting;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isPersisting: () => persisting,
  };
}

/** React binding. The server snapshot is always the fallback, so pre-rendered HTML is stable. */
export function useStore<T>(store: PersistentStore<T>, serverValue: T): T {
  return useSyncExternalStore(store.subscribe, store.get, () => serverValue);
}
