import { useCallback, useState } from 'react';

const MAX_RECENT = 12;

function load<T>(storageKey: string, isValid: (item: unknown) => item is T): T[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isValid) : [];
  } catch {
    return [];
  }
}

function save<T>(storageKey: string, items: T[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // storage may be unavailable
  }
}

/**
 * Choices recently made in a picker, kept in localStorage (per browser) under
 * `storageKey`, newest first, at most 12, deduped by `keyOf`. Stored items that fail
 * `isValid` (old formats, removed styles) are dropped on load. Mirrors `useRecentColors`.
 */
export function useRecentChoices<T>(
  storageKey: string,
  isValid: (item: unknown) => item is T,
  keyOf: (item: T) => string,
) {
  const [recent, setRecent] = useState<T[]>(() => load(storageKey, isValid));

  const push = useCallback(
    (choice: T) => {
      const key = keyOf(choice);
      const next = [choice, ...load(storageKey, isValid).filter((item) => keyOf(item) !== key)];
      const capped = next.slice(0, MAX_RECENT);
      save(storageKey, capped);
      setRecent(capped);
    },
    [storageKey, isValid, keyOf],
  );

  return { recent, push };
}
