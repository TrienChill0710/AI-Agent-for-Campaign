'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  applyBuyerWords,
  decodeBuyerWords,
  encodeBuyerWords,
  type WordcloudBuyerWords,
} from '@makeit-pod/core/artwork/layers/wordcloud/personalization';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { useWordRuleDraft } from '@/components/artwork/editor/panels/shared/useWordRuleDraft';
import { WC_MAIN_WORD_RULE, WC_OTHER_WORDS_RULE } from './wordcloud-word-draft-rules';

const RELAYOUT_DELAY_MS = 300;
const NO_WORDS: WordcloudBuyerWords = { mainWords: [], words: [] };

/**
 * The buyer's words and the cloud drawn from them, all local: the seller layer is read, never
 * written (no store, no undo). Committed tags apply after a short pause, not per keystroke;
 * the canvas bake lays the cloud out again (seller seed, shape and colours kept). Until the
 * buyer gives a word — or after removing them all — the seller's own cloud shows, as on the
 * storefront.
 */
export function useWordcloudBuyerPreviewState(layer: ArtworkWordcloudLayer) {
  const main = useWordRuleDraft([], WC_MAIN_WORD_RULE);
  const others = useWordRuleDraft([], WC_OTHER_WORDS_RULE);
  const [applied, setApplied] = useState<WordcloudBuyerWords>(NO_WORDS);
  const mainWords = main.words;
  const words = others.words;

  useEffect(() => {
    const timer = setTimeout(() => setApplied({ mainWords, words }), RELAYOUT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [mainWords, words]);

  // Through the stored text value, like the storefront and the print file: what the preview
  // shows is what they draw. Moving or restyling the seller layer shows at once.
  const previewLayer = useMemo(
    () => applyBuyerWords(layer, decodeBuyerWords(encodeBuyerWords(applied))),
    [layer, applied],
  );
  return { main, others, previewLayer };
}
