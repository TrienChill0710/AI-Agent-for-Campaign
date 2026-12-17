import type { WordsearchConfig } from '@makeit-pod/core/artwork/layers/wordsearch/engine/types';

/** An inline regenerate error, with the state it was about (see `regenerateErrorKey`). */
export type RegenerateErrorState = { key: string; message: string } | undefined;

/**
 * What a failed Grid or Shape change was about: the layer, its size, shape and words. A
 * failure changes none of them, so the error shows; any later change (another layer, a
 * successful Generate, undo) makes it stale and it hides by itself.
 */
export const regenerateErrorKey = (layerId: string, config: WordsearchConfig): string =>
  JSON.stringify([layerId, config.columns, config.rows, config.shape, config.words]);

export const shownRegenerateError = (error: RegenerateErrorState, key: string): string | null =>
  error?.key === key ? error.message : null;
