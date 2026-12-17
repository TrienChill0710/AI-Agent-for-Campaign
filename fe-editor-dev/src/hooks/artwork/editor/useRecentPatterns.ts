'use client';

import { useRecentlyUsed } from '@/hooks/useRecentlyUsed';
import { patternChoiceKey } from '@/lib/artwork/patternChoice';
import {
  fetchRecentPatterns,
  MAX_RECENT_PATTERNS,
  saveRecentPattern,
} from '@/lib/artwork/recentPatternsApi';

const RECENT_PATTERNS_QUERY_KEY = ['recently-used', 'patterns'] as const;

/** The shop's recently used text patterns, newest first. */
export function useRecentPatterns() {
  const { items, push, remove } = useRecentlyUsed({
    queryKey: RECENT_PATTERNS_QUERY_KEY,
    fetch: fetchRecentPatterns,
    save: saveRecentPattern,
    keyOf: patternChoiceKey,
    max: MAX_RECENT_PATTERNS,
  });
  return { patterns: items, push, removeSrc: remove };
}
