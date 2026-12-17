'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { checkBuyerWords } from '@makeit-pod/core/artwork/layers/wordsearch/personalization';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import { useWordsearchWordsDraft } from './useWordsearchWordsDraft';

export const REGENERATE_DELAY_MS = 150;

type WordsearchConfig = ArtworkWordsearchLayer['wordsearch'];

/**
 * The buyer's words and the grid drawn from them, all local: the seller layer is read, never
 * written. Tags regenerate (debounced) once committed, not per keystroke. A list that does
 * not fit keeps the previous grid and the tags, and says why. Until the buyer types a word the
 * seller's own grid shows; emptying the tags afterwards gives a random-letter grid.
 *
 * Only the Word Search config drives regeneration: moving or resizing the layer redraws the
 * buyer grid in place without running the engine again.
 */
export function useWordsearchBuyerPreviewState(layer: ArtworkWordsearchLayer) {
  const draft = useWordsearchWordsDraft([]);
  const [generated, setGenerated] = useState<WordsearchConfig | null>(null);
  const [fitError, setFitError] = useState<string | null>(null);
  const touched = useRef(false);
  const latestLayer = useRef(layer);
  latestLayer.current = layer;
  const { words } = draft;
  const config = layer.wordsearch;

  useEffect(() => {
    if (!touched.current) {
      if (words.length === 0) return;
      touched.current = true;
    }
    const timer = setTimeout(() => {
      // The grid the storefront and print file draw for these words. Emptied tags give a
      // random-letter grid here (spec); the storefront keeps the seller grid for no words.
      const result = checkBuyerWords({ ...latestLayer.current, wordsearch: config }, words);
      setFitError(result.error);
      if (result.layer) setGenerated(result.layer.wordsearch);
    }, REGENERATE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [words, config]);

  const previewLayer = useMemo(
    () => (generated ? { ...layer, wordsearch: generated } : layer),
    [generated, layer],
  );
  return { draft, previewLayer, error: draft.error ?? fitError };
}
