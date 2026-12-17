import { useEffect, useRef, useState } from 'react';

/** One full Easy → Sold → Yours pass of `BrandLoader`. */
export const BRAND_LOADER_CYCLE_MS = 2100;

interface UseMinimumLoadingOptions {
  /** Count the minimum from mount even if `active` is already false (page-level loaders). */
  fromMount?: boolean;
}

/** Keeps a loader visible until `minMs` has passed since it started, so the animation plays through. */
export function useMinimumLoading(
  active: boolean,
  { fromMount = false }: UseMinimumLoadingOptions = {},
  minMs = BRAND_LOADER_CYCLE_MS,
): boolean {
  const startedAt = useRef<number | null>(active || fromMount ? Date.now() : null);
  const [held, setHeld] = useState(active || fromMount);

  useEffect(() => {
    if (active) {
      startedAt.current ??= Date.now();
      setHeld(true);
      return;
    }
    if (startedAt.current == null) {
      setHeld(false);
      return;
    }
    const remaining = Math.max(0, minMs - (Date.now() - startedAt.current));
    const timer = setTimeout(() => {
      startedAt.current = null;
      setHeld(false);
    }, remaining);
    return () => clearTimeout(timer);
  }, [active, minMs]);

  return active || held;
}
