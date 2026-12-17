'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  prepareRuntimePluginsFor,
  runtimePluginPinsLoaded,
} from '@/lib/artwork/runtimePlugins/prepare';

/**
 * `true` once `value` (an artwork response) can be read: every runtime plugin version it
 * pins is loaded, or loading them has settled (a failed version leaves its layers as unknown
 * kinds). At once for a value that pins nothing or only loaded versions; `false` for no value.
 */
export function useRuntimePluginsReady(value: unknown): boolean {
  const loadedAlready = useMemo(
    () => value !== null && value !== undefined && runtimePluginPinsLoaded([value]),
    [value],
  );
  const [settledFor, setSettledFor] = useState<unknown>(null);

  useEffect(() => {
    if (value === null || value === undefined || loadedAlready) return;
    let active = true;
    void prepareRuntimePluginsFor([value]).then(() => {
      if (active) setSettledFor(value);
    });
    return () => {
      active = false;
    };
  }, [value, loadedAlready]);

  return value !== null && value !== undefined && (loadedAlready || settledFor === value);
}
