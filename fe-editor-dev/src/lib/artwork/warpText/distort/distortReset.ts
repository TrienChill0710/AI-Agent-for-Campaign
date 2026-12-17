import type { TextResizeEdit } from '@makeit-pod/core/artwork/layers/text/commands';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { resetDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { measureMeshWarp } from '@/lib/artwork/warpText/meshWarpMeasure';

/**
 * The edit Reset makes on a distort layer: the flat envelope plus the size the flat text
 * measures at. `useFitLayoutSync` only follows the measure after a knot drag, so without
 * the size the panel W/H would keep the bent size. Before a measure is registered the
 * envelope's own size stands in: flat text fills its envelope edge to edge.
 */
export function planDistortReset(
  layer: ArtworkTextLayer,
): (TextResizeEdit & Required<Pick<TextResizeEdit, 'warp' | 'bounds'>>) | null {
  if (layer.warp.type !== 'distort') return null;
  const payload = resetDistortPoints(layer.warp.payload);
  const warp = { type: 'distort' as const, payload };
  const size = measureMeshWarp({ ...layer, warp }) ?? {
    width: Math.round(payload.topRight.x - payload.topLeft.x),
    height: Math.round(payload.bottomLeft.y - payload.topLeft.y),
  };
  return { warp, bounds: { ...size, rotation: layer.rotation } };
}
