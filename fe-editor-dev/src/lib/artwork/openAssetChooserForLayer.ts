import { findLayerInLayouts } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import type { AssetChooserKind } from '@makeit-pod/core/personalization/assetChooser';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export function openAssetChooserForLayer(
  kind: AssetChooserKind,
  layerId: string,
  options?: { fromAddPanel?: boolean },
): void {
  const store = useArtworkEditorStore.getState();
  const found = findLayerInLayouts(artworkLayerSet, store.layoutItems, layerId);
  if (!found) return;
  const { board } = found;
  if (store.primarySelectedLayerId !== layerId) {
    store.selectLayer(board.id, layerId, kind === 'color' ? 'vector' : kind);
  }
  useAssetChooserStore.getState().openChooser({
    kind,
    layoutId: board.id,
    layerId,
    fromAddPanel: options?.fromAddPanel,
  });
}
