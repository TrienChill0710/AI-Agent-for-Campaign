import { useState, useEffect, useRef } from 'react';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';
import { getArtworkLayerKey } from '@/stores/artworkEditorStore';

// Manages the live size of the distort layer being edited.
// Seeds at font-size height (small) so the onFocus handler can immediately
// measure scrollHeight and correct to the natural content height. Seeding at
// layer.height (360) caused a jarring 360px → one-line jump on first keystroke.
export function useDistortEditSize(
  editingTextLayerId: string | null,
  layers: ArtworkPersistedLayer[] | undefined,
) {
  const [distortEditSize, setDistortEditSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  // Keep a ref so the seeding effect can always read the latest layers without
  // listing `layers` as a dependency. If `layers` were a dep, any parent
  // re-render that produces a new array reference (zoom, selection changes, etc.)
  // would re-trigger the effect and overwrite the user's in-progress text size
  // with the stale stored text — causing the frame to jump back while typing.
  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    if (!editingTextLayerId) {
      setDistortEditSize(null);
      return;
    }
    const layer = layersRef.current?.find(
      (l): l is ArtworkTextLayer =>
        isArtworkTextLayer(l) && getArtworkLayerKey(l) === editingTextLayerId,
    );
    if (layer && editModelOf(layer.warp.type) === 'box') {
      setDistortEditSize({ width: Math.ceil(layer.width), height: Math.ceil(layer.font.size) });
    } else {
      setDistortEditSize(null);
    }
  }, [editingTextLayerId]); // intentionally omit `layers` — use layersRef above

  return { distortEditSize, setDistortEditSize };
}
