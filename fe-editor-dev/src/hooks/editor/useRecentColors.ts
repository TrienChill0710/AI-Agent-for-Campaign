'use client';

import { useCallback } from 'react';
import { useRecentlyUsed } from '@/hooks/useRecentlyUsed';
import {
  fetchRecentColors,
  MAX_RECENT_COLORS,
  normalizeRecentHex,
  saveRecentColor,
} from '@/lib/editor/recentColorsApi';

const RECENT_COLORS_QUERY_KEY = ['recently-used', 'colors'] as const;
const hexKey = (hex: string) => hex;

/** The shop's recently used colors, newest first, shared by every color picker. */
export function useRecentColors() {
  const { items, push } = useRecentlyUsed({
    queryKey: RECENT_COLORS_QUERY_KEY,
    fetch: fetchRecentColors,
    save: saveRecentColor,
    keyOf: hexKey,
    max: MAX_RECENT_COLORS,
  });

  const addColor = useCallback(
    (hex: string) => {
      const normalized = normalizeRecentHex(hex);
      if (normalized) push(normalized);
    },
    [push],
  );

  return { colors: items, addColor };
}
