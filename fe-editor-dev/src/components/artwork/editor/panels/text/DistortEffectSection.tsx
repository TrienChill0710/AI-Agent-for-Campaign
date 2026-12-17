import type React from 'react';
import Button from '@/components/system/Button/Button';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { isDistortPointsDefault } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { planDistortReset } from '@/lib/artwork/warpText/distort/distortReset';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export default function DistortEffectSection(): React.ReactElement {
  const { selectedTextLayer, targetLayers, layoutOf, selectedLayoutId } =
    useArtworkTextPropertyActions();

  if (!selectedTextLayer || selectedTextLayer.warp.type !== 'distort') {
    return <PanelSection title='Effect' />;
  }

  const payload = selectedTextLayer.warp.payload;
  const mode = payload.mode ?? 'normal';
  const isDefault = isDistortPointsDefault(payload) && mode === 'normal';

  // Every selected distort layer in one write, one undo step.
  const handleReset = () => {
    const edits = targetLayers.flatMap((layer) => {
      const layoutId = layoutOf.get(layer.id) ?? selectedLayoutId;
      const edit = layoutId ? planDistortReset(layer) : null;
      return layoutId && edit ? [{ layoutId, layerId: layer.id, ...edit }] : [];
    });
    if (edits.length === 0) return;
    const store = useArtworkEditorStore.getState();
    store.batchUpdateTextLayers(edits);
    store.commitCanvas();
  };

  return (
    <PanelSection title='Effect'>
      <Button
        variant='outline'
        color='neutral'
        size='medium'
        onPress={handleReset}
        isDisabled={isDefault}
        className='w-full'
      >
        Reset
      </Button>
    </PanelSection>
  );
}
