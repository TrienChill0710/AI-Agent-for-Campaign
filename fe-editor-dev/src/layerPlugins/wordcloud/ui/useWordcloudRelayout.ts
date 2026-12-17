'use client';

import { useCallback, useRef } from 'react';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import {
  applyWordcloudLayout,
  type WordcloudLayoutPatch,
} from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import type { WcLayout } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import {
  type ArtworkWordcloudLayer,
  WORDCLOUD_KIND,
} from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { loadLayerOutlines } from './bakeWordcloudContent';
import { computeWordcloudLayout } from './layout/wordcloud-layout-client';
import { WcRelayoutOutcome } from './wordcloud-ui.enum';

/** Layout passes before giving up on a layer that keeps changing while it is computed. */
const MAX_ATTEMPTS = 3;

async function layoutFor(
  layer: ArtworkWordcloudLayer,
  patch: WordcloudLayoutPatch,
): Promise<WcLayout> {
  const config = { ...layer.wordcloud, ...patch };
  const outlines = await loadLayerOutlines(config);
  // A word without outline would be skipped, and the saved layout (its hash still valid)
  // would never be recomputed: refuse instead, the user can Generate again.
  if (outlines.degraded) throw new Error('a word has no outline (font not ready)');
  return (await computeWordcloudLayout(config, outlines)).layout;
}

/** The layout still fits `layer`: only fields it ignores (move, resize, colours, …) changed. */
const stillFits = (layer: ArtworkWordcloudLayer, patch: WordcloudLayoutPatch, layout: WcLayout) =>
  layoutInputsHash({ ...layer.wordcloud, ...patch }) === layout.inputsHash;

/**
 * Applies a layout-affecting edit (Generate, shuffle, …) to the selected Word Cloud together
 * with its new layout, in ONE `updateLayer` command (one undo step). The layout is computed
 * first (async, in the worker); a newer request makes an older one a no-op. A layer moved or
 * repainted meanwhile keeps the layout; one whose layout inputs changed is laid out again
 * against its current state (bounded retries).
 * Resolves how it ended (a `WcRelayoutOutcome`).
 */
export function useWordcloudRelayout() {
  const { layoutId, layer, apply } = useSelectedLayerApply(WORDCLOUD_KIND);
  const requestRef = useRef(0);

  const relayout = useCallback(
    async (patch: WordcloudLayoutPatch = {}): Promise<WcRelayoutOutcome> => {
      if (!layoutId || !layer) return WcRelayoutOutcome.DROPPED;
      const requestId = ++requestRef.current;
      try {
        let base: ArtworkWordcloudLayer = layer;
        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
          const layout = await layoutFor(base, patch);
          if (requestRef.current !== requestId) return WcRelayoutOutcome.DROPPED;
          const laidOut = base;
          let applied = false;
          // `as`: assigned inside the command, so TS must not narrow it to null.
          let changedMeanwhile = null as ArtworkWordcloudLayer | null;
          apply((current) => {
            if (current !== laidOut && !stillFits(current, patch, layout)) {
              changedMeanwhile = current;
              return current;
            }
            applied = true;
            return applyWordcloudLayout(current, patch, layout);
          });
          if (applied) return WcRelayoutOutcome.APPLIED;
          // Not run at all: the layer is gone.
          if (!changedMeanwhile) return WcRelayoutOutcome.DROPPED;
          base = changedMeanwhile;
        }
        return WcRelayoutOutcome.FAILED;
      } catch (error) {
        console.error('Word Cloud layout failed', error);
        return WcRelayoutOutcome.FAILED;
      }
    },
    [layoutId, layer, apply],
  );

  return { relayout };
}
