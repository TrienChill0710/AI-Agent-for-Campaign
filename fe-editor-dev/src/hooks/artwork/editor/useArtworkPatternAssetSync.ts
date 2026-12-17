'use client';

import { useEffect, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { useArtworkPatternAssets } from '@/hooks/artwork/editor/useArtworkPatternAssets';
import { flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { collectPageLayoutItems } from '@makeit-pod/core/artwork/pages/artworkPages';
import {
  collectPatternImageUsages,
  type PatternImageUsage,
} from '@makeit-pod/core/artwork/queries/patternImageUsage';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

/** Patterns picked from the Assets libraries carry no artwork asset id and are not listed here. */
function collectLibraryPatternUrls(
  layoutItems: ReadonlyArray<{ layers?: ArtworkPersistedLayer[] }>,
): Set<string> {
  const urls = new Set<string>();
  for (const item of layoutItems) {
    for (const layer of flattenLeaves(item.layers ?? [])) {
      if (!isArtworkTextLayer(layer)) continue;
      const { pattern } = layer;
      if (pattern.style === 'custom' && pattern.imageSrc && pattern.imageAssetId == null) {
        urls.add(pattern.imageSrc);
      }
    }
  }
  return urls;
}

export function findMissingPatternUsages(
  layoutItems: ReadonlyArray<{ layers?: ArtworkPersistedLayer[] }>,
  availableUrls: Iterable<string>,
): PatternImageUsage[] {
  const available = new Set(availableUrls);
  const libraryUrls = collectLibraryPatternUrls(layoutItems);
  return collectPatternImageUsages(artworkLayerSet, layoutItems).filter(
    (usage) => !available.has(usage.url) && !libraryUrls.has(usage.url),
  );
}

export function useArtworkPatternAssetSync(): void {
  const { isLoaded, patterns } = useArtworkPatternAssets({ refetchOnMount: 'always' });
  const [baselineAtMount] = useState(() => useArtworkEditorStore.getState().baseline);
  const [reportedUrls] = useState(() => new Set<string>());

  useEffect(() => {
    if (!isLoaded) return;
    const reconcile = () => {
      const state = useArtworkEditorStore.getState();
      const { baseline, clearPatternImage } = state;
      if (baseline === baselineAtMount) return;
      // Scan every page, not just the active one's live layoutItems.
      const allLayoutItems = collectPageLayoutItems(state).flatMap((page) => page.layoutItems);
      const missing = findMissingPatternUsages(
        allLayoutItems,
        patterns.map((pattern) => pattern.url),
      );
      for (const usage of missing) {
        clearPatternImage(usage.url);
        if (reportedUrls.has(usage.url)) continue;
        reportedUrls.add(usage.url);
        toast.warn(
          usage.name
            ? `Pattern "${usage.name}" is no longer available.`
            : 'Pattern is no longer available.',
          'Affected layers now use the Stripe pattern instead.',
        );
      }
    };
    reconcile();
    return useArtworkEditorStore.subscribe((state, previous) => {
      if (state.baseline !== previous.baseline) reconcile();
    });
  }, [isLoaded, patterns, baselineAtMount, reportedUrls]);
}
