import { resolveSelectedLeafTargets } from '@/lib/artwork/selectedLeafTargets';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function flipSelectedLayers(axis: 'flipX' | 'flipY'): void {
  const store = useArtworkEditorStore.getState();
  const targets = resolveSelectedLeafTargets(store.selectedLayers, store.layoutItems, (group) => [
    group,
  ]);
  for (const { layoutId, layer } of targets) {
    store.updateLayerTransform(layoutId, layer.id, { [axis]: !(layer.transform?.[axis] ?? false) });
  }
}
