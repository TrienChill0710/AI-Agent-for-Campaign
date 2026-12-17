'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import PatternPicker from '@/components/artwork/editor/panels/shared/PatternPicker';
import { ColorPickerPopover } from '@/components/editor/panels/PanelPopover';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import { SliderField } from '@/components/common/SliderField';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { DEFAULT_CROSSWORD_BACKGROUND_GRADIENT } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import type {
  CrosswordBackgroundStyle,
  CrosswordColorMode,
} from '@makeit-pod/core/artwork/layers/crossword/engine/types';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import type { ArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { patchCrosswordBackground } from '@makeit-pod/core/artwork/layers/crossword/commands';

const BACKGROUND_TABS = [
  { id: 'color', label: 'Color' },
  { id: 'pattern', label: 'Pattern' },
];

export default function CrosswordBackgroundSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer: selectedCrosswordLayer } = useSelectedLayer('crossword');
  const layerId = selectedCrosswordLayer?.id ?? null;
  const background = selectedCrosswordLayer?.crossword.background ?? null;
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const updateBackground = useCallback(
    (patch: Partial<CrosswordBackgroundStyle>) => {
      if (!selectedLayoutId || !layerId) return;
      useArtworkEditorStore
        .getState()
        .updateLayer(selectedLayoutId, layerId, (layer: ArtworkCrosswordLayer) =>
          patchCrosswordBackground(layer, patch),
        );
    },
    [selectedLayoutId, layerId],
  );

  if (!background) {
    return <PanelSection title='Background' />;
  }

  const isGradient = background.colorMode === 'gradient';
  const gradient = background.gradient ?? DEFAULT_CROSSWORD_BACKGROUND_GRADIENT;

  return (
    <PanelSection title='Background'>
      <div className='flex flex-col gap-2'>
        <SegmentedTab
          fullWidth
          size='small'
          items={BACKGROUND_TABS}
          selectedKey={background.mode}
          onSelectionChange={(key) =>
            updateBackground({ mode: key === 'pattern' ? 'pattern' : 'color' })
          }
        />

        {background.mode === 'color' ? (
          <>
            <div
              ref={anchorRef}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-2 py-2 transition-colors ${
                isPickerOpen
                  ? 'border-(--border-primary-light-selected)'
                  : 'border-(--border-neutral-light)'
              }`}
              onClick={() => setIsPickerOpen(true)}
            >
              <div className='flex flex-1 items-center gap-2'>
                <div
                  className='h-5 w-5 shrink-0 rounded border border-(--border-neutral-light)'
                  style={
                    isGradient
                      ? {
                          background: `linear-gradient(to right, ${gradient.start.color}, ${gradient.end.color})`,
                        }
                      : { backgroundColor: background.color }
                  }
                />
                <div className='flex items-center gap-0.5 text-sm font-normal text-(--content-neutral-strong)'>
                  {isGradient ? (
                    <span>Gradient</span>
                  ) : (
                    <>
                      <span>#</span>
                      <span>{background.color.replace('#', '').toUpperCase()}</span>
                    </>
                  )}
                </div>
              </div>
              {!isGradient ? (
                <>
                  <div className='h-5 w-px bg-(--border-neutral-light)' />
                  <span className='text-sm font-normal text-(--content-neutral-medium)'>
                    {background.opacity}%
                  </span>
                </>
              ) : null}
            </div>

            <ColorPickerPopover
              isOpen={isPickerOpen}
              triggerRef={anchorRef}
              headerTitle='Background'
              color={background.color}
              opacity={background.opacity}
              initialMode={background.colorMode}
              gradientStart={gradient.start}
              gradientEnd={gradient.end}
              onColorChange={(color) => updateBackground({ color })}
              onOpacityChange={(opacity) => updateBackground({ opacity })}
              onGradientChange={(next: { start: GradientStop; end: GradientStop }) =>
                updateBackground({ gradient: { start: next.start, end: next.end } })
              }
              onModeChange={(mode: CrosswordColorMode) => updateBackground({ colorMode: mode })}
              onClose={() => setIsPickerOpen(false)}
            />
          </>
        ) : (
          <div className='flex flex-col gap-3'>
            <PatternPicker
              style={background.pattern}
              imageSrc={background.patternImageDataUrl}
              imageName={background.patternImageName}
              imageAssetId={background.patternImageAssetId ?? null}
              onChange={(value) =>
                updateBackground(
                  'imageSrc' in value
                    ? {
                        pattern: value.style,
                        patternImageDataUrl: value.imageSrc,
                        patternImageName: value.imageName,
                        patternImageAssetId: value.imageAssetId,
                      }
                    : { pattern: value.style },
                )
              }
            />

            <SliderField
              label='Scale'
              value={background.patternScale}
              onChange={(value) => updateBackground({ patternScale: value })}
              min={1}
              max={500}
              unit='%'
            />
          </div>
        )}
      </div>
    </PanelSection>
  );
}
