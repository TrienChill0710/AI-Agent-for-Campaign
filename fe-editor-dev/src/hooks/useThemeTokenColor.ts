import { useSyncExternalStore } from 'react';

const THEME_ATTRIBUTE = 'data-theme';
const resolvedByTheme = new Map<string, string>();

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [THEME_ATTRIBUTE],
  });
  return () => observer.disconnect();
}

function readThemeToken(token: string, fallback: string): string {
  const root = document.documentElement;
  const key = `${root.getAttribute(THEME_ATTRIBUTE) ?? ''}|${token}`;
  const cached = resolvedByTheme.get(key);
  if (cached) return cached;
  const value = getComputedStyle(root).getPropertyValue(token).trim();
  if (!value) return fallback;
  resolvedByTheme.set(key, value);
  return value;
}

export function useThemeTokenColor(token: string, fallback: string): string {
  return useSyncExternalStore(
    subscribeToTheme,
    () => readThemeToken(token, fallback),
    () => fallback,
  );
}
