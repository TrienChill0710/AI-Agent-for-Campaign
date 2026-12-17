import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { defaultCircleTextPayload } from '@/lib/artwork/warpText/circle/circleTextDefaults';
import { defaultCircleDiameter } from '@/lib/artwork/textInsertion';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function resetCircleText(layoutId: string, layer: ArtworkTextLayer): void {
  if (layer.warp.type !== 'circle') return;
  const store = useArtworkEditorStore.getState();
  const layout = store.layoutItems.find((item) => item.id === layoutId);
  if (!layout) return;
  const diameter = defaultCircleDiameter(layout);
  const radius = diameter / 2;
  store.resizeTextLayer(layoutId, layer.id, {
    bounds: { width: diameter, height: diameter, rotation: layer.rotation },
    position: {
      x: layer.xCoordinate + (layer.width - diameter) / 2,
      y: layer.yCoordinate + (layer.height - diameter) / 2,
    },
    warp: { type: 'circle', payload: defaultCircleTextPayload(radius, radius) },
  });
  store.commitCanvas();
}
