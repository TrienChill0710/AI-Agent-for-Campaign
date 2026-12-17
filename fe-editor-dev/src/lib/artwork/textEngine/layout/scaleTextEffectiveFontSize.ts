import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import type { ArtworkTextLayerModel } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  computeScaleTextEditMetrics,
  computeScaleTextOffFontSize,
  type ScaleTextEditMetrics,
} from '@makeit-pod/core/artwork/layers/text/scaleTextEditMetrics';

export function getScaleTextEditMetrics(
  layer: ArtworkTextLayerModel,
): Promise<ScaleTextEditMetrics | null> {
  return computeScaleTextEditMetrics(fontEngine, layer);
}

export async function getScaleTextEffectiveFontSize(
  layer: ArtworkTextLayerModel,
): Promise<number | null> {
  const metrics = await getScaleTextEditMetrics(layer);
  return metrics ? metrics.fontSize : null;
}

/** The font size a scale-text layer keeps when scaling is turned off (`computeScaleTextOffFontSize`). */
export function getScaleTextOffFontSize(layer: ArtworkTextLayerModel): Promise<number | null> {
  return computeScaleTextOffFontSize(fontEngine, layer);
}
