import { useMemo } from 'react';
import type { BBox } from '@makeit-pod/core/artwork/layers/text/warp/engine/curveMath';
import {
  distributeEnvelopeCharacters,
  type EnvelopeCharacter,
  type EnvelopeCurves,
  envelopeBoundingBox,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/envelopeMath';
import type { DistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';
import {
  buildDistortEnvelope,
  defaultDistortPoints,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import type { EnvelopeBox } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';
import { measureText } from '@/lib/artwork/warpText/textMeasure';
import type { ArtworkTextAlign } from '@makeit-pod/core/artwork/engines/text/types';
import { useFontReady } from './useFontReady';

export interface UseWarpTextDistortOptions {
  text: string;
  envelope: EnvelopeBox;
  fontSize: number;
  fontFamily: string;
  letterSpacing?: number;
  alignment?: ArtworkTextAlign;
  distortPoints?: DistortPoints;
}

export interface UseWarpTextDistortResult {
  characters: EnvelopeCharacter[];
  charWidths: number[];
  charHeight: number;
  boundingBox: BBox;
  curves: EnvelopeCurves | null;
  renderOffset: { x: 0; y: 0 };
  isReady: boolean;
}

export function useWarpTextDistort(options: UseWarpTextDistortOptions): UseWarpTextDistortResult {
  const fontsReady = useFontReady(options.fontFamily, options.fontSize);

  return useMemo<UseWarpTextDistortResult>(() => {
    const empty: UseWarpTextDistortResult = {
      characters: [],
      charWidths: [],
      charHeight: options.fontSize,
      boundingBox: { x: 0, y: 0, width: 0, height: 0 },
      curves: null,
      renderOffset: { x: 0, y: 0 },
      isReady: fontsReady,
    };
    if (!fontsReady) return empty;

    const letterSpacing = options.letterSpacing ?? 0;
    const { widths } = measureText(
      options.text,
      options.fontSize,
      options.fontFamily,
      letterSpacing,
    );

    const curves = buildDistortEnvelope(
      options.distortPoints ?? defaultDistortPoints(options.envelope.width, options.fontSize),
      options.envelope.width,
    );

    const characters = distributeEnvelopeCharacters({
      text: options.text,
      envelope: curves,
      charWidths: widths,
      fontSize: options.fontSize,
      letterSpacing,
      alignment: options.alignment,
    });

    return {
      characters,
      charWidths: widths,
      charHeight: options.fontSize,
      boundingBox: envelopeBoundingBox(characters, widths, options.fontSize),
      curves,
      renderOffset: { x: 0, y: 0 },
      isReady: true,
    };
  }, [
    fontsReady,
    options.text,
    options.envelope,
    options.fontSize,
    options.fontFamily,
    options.letterSpacing,
    options.alignment,
    options.distortPoints,
  ]);
}
