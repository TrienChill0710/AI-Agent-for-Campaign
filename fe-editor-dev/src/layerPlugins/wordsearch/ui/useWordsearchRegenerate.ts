'use client';

import { useCallback } from 'react';
import {
  type RegenerateInput,
  regenerateWordsearch,
} from '@makeit-pod/core/artwork/layers/wordsearch/commands';
import type { WsFitError } from '@makeit-pod/core/artwork/layers/wordsearch/engine/wordsearch.enum';
import { useWordsearchLayerActions } from './useWordsearchLayerActions';

interface RegenerateOutcome {
  error?: WsFitError;
  /** Words behind the error. */
  words?: string[];
}

/**
 * Regenerates the grid of the selected layer in ONE `updateLayer` command (one undo step).
 * On failure nothing is applied: the old grid and every other setting stay as they were.
 */
export function useWordsearchRegenerate() {
  const { layer, apply } = useWordsearchLayerActions();
  return useCallback(
    (input: RegenerateInput): RegenerateOutcome => {
      if (!layer) return {};
      const result = regenerateWordsearch(layer, input);
      if (result.error) return { error: result.error, words: result.words };
      // The validated grid is applied as is; only a layer changed in between is redone.
      apply((current) =>
        current === layer ? result.layer : regenerateWordsearch(current, input).layer,
      );
      return {};
    },
    [layer, apply],
  );
}
