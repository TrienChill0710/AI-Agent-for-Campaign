'use client';

import { createContext, useContext, useEffect } from 'react';
import type { PreviewRegion } from '../parts/ReferencePreview';
import type { FormTextBlock } from './forms';

/**
 * What an open form is showing, so a host canvas can mirror it: region
 * highlights on the source image, ghost names in the Layer panel, and so on.
 * Names are matched to layers by their current or default name.
 */
export type CanvasPreview =
  /** Source question: the option under the pointer. */
  | { kind: 'source'; hovered?: string; picked?: string }
  /** Text blocks of the source image; `active` is strong, the rest dashed. */
  | {
      kind: 'regions';
      image: string;
      regions: PreviewRegion[];
      active?: number | 'all';
      picked?: number | 'all';
    }
  /** Review cards: values as edited (used when the layers are created). */
  | { kind: 'textBlocks'; image: string; blocks: FormTextBlock[]; active?: number }
  /** Rename scope question: the panel switches to selection mode. */
  | { kind: 'scope'; scope: 'selection' | 'layout'; hoverAll: boolean }
  /** Names about to be given (ghost names); `glow` lights the target rows. */
  | {
      kind: 'names';
      names: { oldName: string; newName: string; duplicate?: boolean }[];
      loading?: boolean;
      glow?: boolean;
    };

/** What the host editor tells the chat about the canvas (live). */
export interface FioraCanvas {
  /** Layers selected in the Layer panel right now. */
  selectedLayers: number;
  /** Maps a sample asset path (e.g. /fiora/samples/poster-ref.svg) to where the host serves it. */
  asset: (src: string) => string;
  /** An open form reports what it shows; null when it closes. */
  preview?: (preview: CanvasPreview | null) => void;
  /** Is the layer with this (current or default) name lit up on the canvas or in the Layer panel? */
  isLinked?: (name: string) => boolean;
  /** The chat points at a layer by name (hovering a Name row or chip). */
  point?: (name: string | null) => void;
}

export const FioraCanvasContext = createContext<FioraCanvas>({
  selectedLayers: 0,
  asset: (src) => src,
});

export const useFioraCanvas = () => useContext(FioraCanvasContext);

/** Publishes a form's preview while the form is live; clears it when it closes. */
export function useCanvasPreview(preview: CanvasPreview | null, live: boolean) {
  const { preview: publish } = useFioraCanvas();
  const key = JSON.stringify(preview);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `preview`.
  useEffect(() => {
    if (!publish || !live) return;
    publish(preview);
  }, [publish, live, key]);
  useEffect(() => {
    if (!publish || !live) return;
    return () => publish(null);
  }, [publish, live]);
}
