'use client';

import type React from 'react';
import { useCallback } from 'react';
import RadioGroup, { Radio } from '@/components/system/RadioGroup/RadioGroup';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import type { ArtworkVectorColorMode } from '@makeit-pod/core/artwork/layers/vector/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useSelectedVectorLayer } from '@/hooks/artwork/editor/useSelectedVectorLayer';
import { useTheme } from '@/hooks/useTheme';
import styles from './VectorColorModeSection.module.css';

export default function VectorColorModeSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedVectorLayer();
  const { theme } = useTheme();

  const layoutId = selectedLayoutId;
  const layerId = selectedLayer?.id;
  const colorMode = selectedLayer?.colorMode ?? 'full';
  const isMonochrome = selectedLayer?.isMonochrome ?? false;
  const hasFill = !!selectedLayer?.fill;

  const handleModeChange = useCallback(
    (value: string) => {
      if (!layoutId || !layerId) return;
      const mode = value as ArtworkVectorColorMode;
      const store = useArtworkEditorStore.getState();
      store.setVectorColorMode(layoutId, layerId, mode);
      if (mode === 'single' && !hasFill) {
        store.setVectorFill(layoutId, layerId, {
          hex: theme === 'dark' ? '#FFFFFF' : '#000000',
          alpha: 100,
        });
      }
    },
    [layoutId, layerId, hasFill, theme],
  );

  return (
    <PanelSection title='Color Mode'>
      <RadioGroup
        aria-label='Color mode'
        value={colorMode}
        onChange={handleModeChange}
        className={styles.radioGroup}
      >
        <Radio value='full' className={styles.radio}>
          Full Color
        </Radio>
        <Radio value='single' className={styles.radio} isDisabled={!isMonochrome}>
          Single Color
        </Radio>
      </RadioGroup>
    </PanelSection>
  );
}
