'use client';

import type React from 'react';
import { useEffect } from 'react';
import Divider from '@/components/common/Divider';
import SolidColorPicker from '@/components/artwork/editor/panels/presets/color/SolidColorPicker';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import { PANEL_ASIDE_BASE_CLASS } from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import {
  colorToLayoutBackground,
  layoutBackgroundToColor,
} from '@/lib/artwork/layoutBackgroundColor';
import { useLayoutBackgroundPanelStore } from '@/stores/artwork/layoutBackgroundPanelStore';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export default function LayoutBackgroundPanel(): React.ReactElement | null {
  const layoutId = useLayoutBackgroundPanelStore((state) => state.layoutId);
  const close = useLayoutBackgroundPanelStore((state) => state.close);
  const background = useArtworkEditorStore((state) => {
    if (!layoutId || state.primarySelectedLayerId !== null || state.selectedLayers.length > 0)
      return null;
    if (state.selectedLayoutIds.length !== 1 || state.selectedLayoutIds[0] !== layoutId)
      return null;
    return state.layoutItems.find((item) => item.id === layoutId)?.background ?? null;
  });

  useEffect(() => {
    if (layoutId && !background) close();
  }, [layoutId, background, close]);

  if (!layoutId || !background) return null;

  const color = layoutBackgroundToColor(background);

  return (
    <aside
      className={`${PANEL_ASIDE_BASE_CLASS} panel-width-260`}
      data-panel
      aria-label='Choose color'
    >
      <PresetPanelHeader className='shrink-0 pb-5' title='Choose color' onClose={close} />
      <Divider />
      <div className='min-h-0 flex-1 overflow-y-auto'>
        <SolidColorPicker
          color={color}
          selectedColor={color.alpha === 0 ? undefined : color}
          onChange={(next) => {
            const sameHex = next.hex.toLowerCase() === color.hex.toLowerCase();
            if (sameHex && (next.alpha ?? 100) === (color.alpha ?? 100)) return;
            const revealsColor = color.alpha === 0 && next.alpha === 0;
            useArtworkEditorStore
              .getState()
              .setLayoutBackground(
                layoutId,
                colorToLayoutBackground(revealsColor ? { ...next, alpha: 100 } : next),
              );
          }}
        />
      </div>
    </aside>
  );
}
