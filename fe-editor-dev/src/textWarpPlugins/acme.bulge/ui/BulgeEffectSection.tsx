'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { SliderField } from '@/components/common/SliderField';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/** How much the Bulge text swells at its centre, in percent of the box height. */
export default function BulgeEffectSection(): React.ReactElement {
  const { selectedTextLayer, updateTextWarp } = useArtworkTextPropertyActions();

  if (!selectedTextLayer || selectedTextLayer.warp.type !== 'acme.bulge') {
    return <PanelSection title='Effect' />;
  }

  const { amount } = selectedTextLayer.warp.payload;

  return (
    <PanelSection title='Effect'>
      <SliderField
        label='Bulge'
        value={Math.round(amount * 100)}
        onChange={(value) =>
          updateTextWarp({ type: 'acme.bulge', payload: { amount: value / 100 } })
        }
        onChangeEnd={() => useArtworkEditorStore.getState().commitCanvas()}
        min={0}
        max={100}
        unit='%'
      />
    </PanelSection>
  );
}
