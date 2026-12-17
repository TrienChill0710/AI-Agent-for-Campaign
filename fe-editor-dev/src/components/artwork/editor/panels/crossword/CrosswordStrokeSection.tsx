'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import StrokeIcon from '@/assets/icons/artwork/stroke.svg';
import { ColorPickerPopover } from '@/components/editor/panels/PanelPopover';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { STROKE_POSITION_OPTIONS } from '@/constants/artwork.constants';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { DEFAULT_CROSSWORD_STROKE_GRADIENT } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import type {
  CrosswordColorMode,
  CrosswordStrokePosition,
  CrosswordStrokeStyle,
} from '@makeit-pod/core/artwork/layers/crossword/engine/types';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import type { ArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { patchCrosswordStroke } from '@makeit-pod/core/artwork/layers/crossword/commands';

export default function CrosswordStrokeSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer: selectedCrosswordLayer } = useSelectedLayer('crossword');
  const layerId = selectedCrosswordLayer?.id ?? null;
  const stroke = selectedCrosswordLayer?.crossword.stroke ?? null;
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const updateStroke = useCallback(
    (patch: Partial<CrosswordStrokeStyle>) => {
      if (!selectedLayoutId || !layerId) return;
      useArtworkEditorStore
        .getState()
        .updateLayer(selectedLayoutId, layerId, (layer: ArtworkCrosswordLayer) =>
          patchCrosswordStroke(layer, patch),
        );
    },
    [selectedLayoutId, layerId],
  );

  if (!stroke) {
    return <PanelSection title='Stroke' />;
  }

  const isExpanded = stroke.enabled;
  const isGradient = stroke.colorMode === 'gradient';
  const gradient = stroke.gradient ?? DEFAULT_CROSSWORD_STROKE_GRADIENT;

  return (
    <PanelSection
      title='Stroke'
      expanded={isExpanded}
      action={
        <SectionToggleButton
          expanded={isExpanded}
          label='Toggle stroke section'
          onClick={() =>
            updateStroke({
              enabled: !isExpanded,
              width: !isExpanded ? Math.max(1, stroke.width || 1) : stroke.width,
            })
          }
        />
      }
    >
      {isExpanded ? (
        <div className='flex flex-col gap-1'>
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
                    : { backgroundColor: stroke.color }
                }
              />
              <div className='flex items-center gap-0.5 text-sm font-normal text-(--content-neutral-strong)'>
                {isGradient ? (
                  <span>Gradient</span>
                ) : (
                  <>
                    <span>#</span>
                    <span>{stroke.color.replace('#', '').toUpperCase()}</span>
                  </>
                )}
              </div>
            </div>
            {!isGradient ? (
              <>
                <div className='h-5 w-px bg-(--border-neutral-light)' />
                <span className='text-sm font-normal text-(--content-neutral-medium)'>
                  {stroke.opacity}%
                </span>
              </>
            ) : null}
          </div>

          <ColorPickerPopover
            isOpen={isPickerOpen}
            triggerRef={anchorRef}
            headerTitle='Stroke'
            color={stroke.color}
            opacity={stroke.opacity}
            initialMode={stroke.colorMode}
            gradientStart={gradient.start}
            gradientEnd={gradient.end}
            onColorChange={(color) => updateStroke({ color })}
            onOpacityChange={(opacity) => updateStroke({ opacity })}
            onGradientChange={(next: { start: GradientStop; end: GradientStop }) =>
              updateStroke({ gradient: { start: next.start, end: next.end } })
            }
            onModeChange={(mode: CrosswordColorMode) => updateStroke({ colorMode: mode })}
            onClose={() => setIsPickerOpen(false)}
          />

          <div className='flex items-center gap-1'>
            <Select
              aria-label='Stroke position'
              selectedKey={stroke.position}
              onSelectionChange={(key) =>
                updateStroke({ position: String(key) as CrosswordStrokePosition })
              }
              placeholder='Position'
              className='w-1/2! min-w-0!'
              triggerClassName='h-9!'
            >
              {STROKE_POSITION_OPTIONS.map((option) => (
                <SelectItem key={option.value} id={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
            <LabeledNumberInput
              icon={StrokeIcon}
              tooltip='Weight'
              integerOnly
              value={stroke.width}
              onChange={(width) => updateStroke({ width })}
              min={0}
              max={20}
              className='w-1/2'
            />
          </div>
        </div>
      ) : null}
    </PanelSection>
  );
}
