import type { TextMask } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { renderTextPattern } from '@/lib/artwork/textEngine/effects/renderTextPattern';
import { renderTextShadow } from '@/lib/artwork/textEngine/effects/renderTextShadow';
import { renderTextShadowForeground } from '@/lib/artwork/textEngine/effects/renderTextShadowForeground';
import {
  renderTextStroke,
  type TextEffectCanvasLayer,
} from '@/lib/artwork/textEngine/effects/renderTextStroke';

export type TextEffectLayers = {
  shadowCanvas: TextEffectCanvasLayer | null;
  shadowForegroundCanvas: TextEffectCanvasLayer | null;
  strokeCanvas: TextEffectCanvasLayer | null;
  patternCanvas: TextEffectCanvasLayer | null;
};

export type TextEffectLayerReuse = {
  effects: TextEffectLayers;
  shadow: boolean;
  shadowForeground: boolean;
  stroke: boolean;
  pattern: boolean;
};

export async function renderEffectLayers(
  layer: ArtworkTextLayer,
  mask: TextMask,
  scale: number,
  reuse?: TextEffectLayerReuse,
  shadowScale = scale,
): Promise<TextEffectLayers> {
  const shadowCanvas = reuse?.shadow
    ? reuse.effects.shadowCanvas
    : renderTextShadow(layer, mask, shadowScale);
  const shadowForegroundCanvas = reuse?.shadowForeground
    ? reuse.effects.shadowForegroundCanvas
    : renderTextShadowForeground(layer, mask, shadowScale);
  const strokeCanvas = reuse?.stroke
    ? reuse.effects.strokeCanvas
    : renderTextStroke(layer, mask, scale);
  const patternCanvas = reuse?.pattern
    ? reuse.effects.patternCanvas
    : await renderTextPattern(layer, mask, scale);

  return {
    shadowCanvas,
    shadowForegroundCanvas,
    strokeCanvas,
    patternCanvas,
  };
}
