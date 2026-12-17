import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import {
  checkWordList,
  decodeWordList,
  type PersonalizationFacet,
  type PersonalizationInput,
} from '@makeit-pod/core/artwork/plugin/api';
import { validatePersonalization } from '@makeit-pod/core/personalization/layerPersonalization';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

/**
 * Why the buyer's `text` cannot be used on the option's source `layer`, or `null`: the limits
 * of `input` first, then the kind's own check (e.g. the words fit the Word Search grid, the
 * link fits the QR code). An empty text is the seller's own value: always fine.
 */
export async function checkOptionValue(
  input: PersonalizationInput,
  layer: SelectableArtworkLayer,
  facet: PersonalizationFacet,
  text: string,
): Promise<string | null> {
  if (!text.trim()) return null;
  if (input.format === 'WORD_LIST') {
    const error = checkWordList(input, decodeWordList(input, text));
    if (error) return error;
  }
  if (input.format === 'URL' && input.maxLength !== undefined && text.length > input.maxLength) {
    return `Up to ${input.maxLength} characters`;
  }
  return validatePersonalization(artworkLayerSet, layer, facet, { text });
}
