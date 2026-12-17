'use client';

import { useEffect, useMemo } from 'react';
import { applyLayoutCorrection, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { freezeWordcloudSnapshot } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import { isSnapshotCurrent } from '@makeit-pod/core/artwork/layers/wordcloud/engine/resolve-layout';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { computeWordcloudSnapshot } from './bakeWordcloudContent';

/** A font still loading (or a dropped request) leaves no snapshot: retry a few times. */
export const SNAPSHOT_TRIES = 4;
export const SNAPSHOT_RETRY_MS = 3000;

/**
 * Keeps what the canvas draws in the document: when a Word Cloud's saved layout or paint is
 * missing or stale (a new or template layer, a colour edit), computes the snapshot the bake
 * draws and stores it on the layer without an undo step (`applyLayoutCorrection`). A save then
 * persists exactly what the seller sees, and later engine or paint changes never move or
 * repaint it (user 2026-12-07). Storing it marks the page dirty so it reaches the next save.
 */
export function useWordcloudSnapshotSync(layoutId: string, layer: ArtworkWordcloudLayer): void {
  const config = layer.wordcloud;
  const layerId = layer.id;
  // Hashes the config: once per config, not every render.
  const current = useMemo(() => isSnapshotCurrent(config), [config]);

  useEffect(() => {
    if (current) return;
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const attempt = (triesLeft: number) =>
      computeWordcloudSnapshot(config)
        .then((snapshot) => {
          if (cancelled) return;
          if (!snapshot) {
            if (triesLeft > 1) retry = setTimeout(() => attempt(triesLeft - 1), SNAPSHOT_RETRY_MS);
            return;
          }
          applyLayoutCorrection(
            () =>
              useArtworkEditorStore
                .getState()
                .updateLayer(layoutId, layerId, (latest: ArtworkWordcloudLayer) =>
                  freezeWordcloudSnapshot(latest, snapshot),
                ),
            { markDirty: true },
          );
        })
        .catch((error) => console.warn('Word Cloud snapshot not stored', error));
    void attempt(SNAPSHOT_TRIES);
    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
  }, [current, config, layoutId, layerId]);
}
