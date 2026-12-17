import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import type { TextMeasurementSource } from '@makeit-pod/core/artwork/layers/text/measurementSource';

/** Warp ink offset per text layer, written by the text canvas items as they draw. */
export const warpBoundsCache = new Map<string, { x: number; y: number }>();
/** Measured ink size per text layer, written by the text canvas items as they draw. */
export const measuredSizeCache = new Map<string, { width: number; height: number }>();
/** Unwarped text geometry per layer: the size a special text is inserted at, and resets to. */
export const textBaseGeometryCache = new Map<string, TextGeometry>();

/** The editor's canvas measurements, passed to core bounds queries and commands. */
export const editorTextMeasurements: TextMeasurementSource = {
  getMeasuredSize: (layerId) => measuredSizeCache.get(layerId),
  getWarpBounds: (layerId) => warpBoundsCache.get(layerId),
};
