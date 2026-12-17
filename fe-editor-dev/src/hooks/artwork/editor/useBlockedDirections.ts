import { useMemo, useRef } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { getBlockedDirections, type ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

const EMPTY_SET: Set<ArtworkLayoutDirection> = new Set();

function sameMembers(a: Set<ArtworkLayoutDirection>, b: Set<ArtworkLayoutDirection>): boolean {
  if (a.size !== b.size) return false;
  for (const direction of a) {
    if (!b.has(direction)) return false;
  }
  return true;
}

/**
 * Computes the blocked-directions set per board and caches each entry so the
 * returned `Set` keeps a stable reference while a board's blocked directions
 * are unchanged, even though `layouts` is a new array on every caller
 * rerender. `ArtworkBoardCard` is wrapped in `React.memo` with the default
 * `Object.is` compare, so an unstable `Set` prop would otherwise bust
 * memoization on every render.
 */
export function useBlockedDirections(
  layouts: readonly ArtworkLayoutItem[],
): Map<string, Set<ArtworkLayoutDirection>> {
  const cacheRef = useRef<Map<string, Set<ArtworkLayoutDirection>>>(new Map());

  return useMemo(() => {
    const previousCache = cacheRef.current;
    const nextCache = new Map<string, Set<ArtworkLayoutDirection>>();
    const result = new Map<string, Set<ArtworkLayoutDirection>>();
    for (const board of layouts) {
      const computed = getBlockedDirections(board, layouts);
      const normalized = computed.size > 0 ? computed : EMPTY_SET;
      // Reuse the board's previous Set when its members haven't changed, so
      // `React.memo` sees a stable reference instead of a fresh Set every
      // render — the deterministic computation would otherwise defeat the
      // point of caching by always allocating a new object.
      const previous = previousCache.get(board.id);
      const directions = previous && sameMembers(previous, normalized) ? previous : normalized;
      nextCache.set(board.id, directions);
      result.set(board.id, directions);
    }
    cacheRef.current = nextCache;
    return result;
  }, [layouts]);
}
