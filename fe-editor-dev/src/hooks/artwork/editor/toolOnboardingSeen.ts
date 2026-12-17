'use client';

function readSeenFlags(storageKey: string): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function hasToolOnboardingSeen(storageKey: string, kind: string): boolean {
  if (typeof window === 'undefined') return true;
  return Boolean(readSeenFlags(storageKey)[kind]);
}

export function markToolOnboardingSeen(storageKey: string, kind: string): void {
  if (typeof window === 'undefined') return;
  try {
    const flags = readSeenFlags(storageKey);
    flags[kind] = true;
    localStorage.setItem(storageKey, JSON.stringify(flags));
  } catch {
    // ignore
  }
}

export function createToolOnboardingSeen(storageKey: string, namespace: string) {
  return {
    hasSeen: (kind: string) => hasToolOnboardingSeen(storageKey, `${namespace}-${kind}`),
    markSeen: (kind: string) => markToolOnboardingSeen(storageKey, `${namespace}-${kind}`),
  };
}
