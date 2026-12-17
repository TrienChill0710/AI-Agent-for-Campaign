'use client';

import type React from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import FontFamilyPicker from '@/components/artwork/editor/panels/text/FontFamilyPicker';
import { ColorPickerPopover } from '@/components/editor/panels/PanelPopover';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { familyChangePatch } from '@/components/artwork/editor/panels/text/TypographyControls';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import { useFontWeightOptions } from '@/hooks/artwork/editor/useFontWeightOptions';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { aggregate, isMixed } from '@/components/artwork/editor/panels/shared/mixed';
import {
  forEachSelectionTarget,
  resolveBroadcastIds,
} from '@makeit-pod/core/artwork/queries/selection';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import type { ArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { DEFAULT_CROSSWORD_TEXT_GRADIENT } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import type {
  CrosswordColorMode,
  CrosswordTextStyle,
} from '@makeit-pod/core/artwork/layers/crossword/engine/types';
import { patchCrosswordText } from '@makeit-pod/core/artwork/layers/crossword/commands';

export default function CrosswordTextStyleSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer: selectedCrosswordLayer } = useSelectedLayer('crossword');
  const { commonKind, ids, layers, layoutOf } = useArtworkPropertySelection();
  const layerId = selectedCrosswordLayer?.id ?? null;
  const text = selectedCrosswordLayer?.crossword.text ?? null;
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const crosswordLayers = commonKind === 'crossword' ? (layers as ArtworkCrosswordLayer[]) : [];
  const targetIds = useMemo(
    () => resolveBroadcastIds(commonKind, 'crossword', ids, layerId),
    [commonKind, ids, layerId],
  );

  const familyLabel = text ? getFontFamilyLabel(text.fontFamily) : 'Inter';
  const availableWeightOptions = useFontWeightOptions(familyLabel);

  const updateText = useCallback(
    (patch: Partial<CrosswordTextStyle>) => {
      if (targetIds.length === 0) return;
      const store = useArtworkEditorStore.getState();
      forEachSelectionTarget(targetIds, layoutOf, selectedLayoutId, (layoutId, id) =>
        store.updateLayer(layoutId, id, (layer: ArtworkCrosswordLayer) =>
          patchCrosswordText(layer, patch),
        ),
      );
    },
    [layoutOf, selectedLayoutId, targetIds],
  );

  if (!text) {
    return <PanelSection title='Text style' />;
  }

  const multi = crosswordLayers.length > 1;
  const colorIsMixed = multi && isMixed(aggregate(crosswordLayers, (l) => l.crossword.text.color));
  const opacityIsMixed =
    multi && isMixed(aggregate(crosswordLayers, (l) => l.crossword.text.opacity));
  const weightIsMixed =
    multi && isMixed(aggregate(crosswordLayers, (l) => l.crossword.text.fontWeight));
  const isGradient = text.colorMode === 'gradient';
  const gradient = text.gradient ?? DEFAULT_CROSSWORD_TEXT_GRADIENT;

  return (
    <PanelSection title='Text style'>
      <div className='flex flex-col gap-1'>
        <FontFamilyPicker
          value={text.fontFamily}
          weight={text.fontWeight}
          onChange={(newFamily, preferredWeight) => {
            const patch = familyChangePatch(newFamily, text.fontWeight, preferredWeight);
            updateText({
              fontFamily: patch.family,
              ...(patch.weight !== undefined ? { fontWeight: patch.weight } : {}),
            });
          }}
        />

        <Select
          aria-label='Font weight'
          selectedKey={weightIsMixed ? undefined : String(text.fontWeight)}
          onSelectionChange={(key) => updateText({ fontWeight: Number(key) })}
          placeholder={weightIsMixed ? 'Mixed' : 'Weight'}
          className='w-full!'
          triggerClassName='h-9!'
        >
          {availableWeightOptions.map((option) => (
            <SelectItem key={option.value} id={option.value} textValue={option.label}>
              {option.label}
            </SelectItem>
          ))}
        </Select>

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
                colorIsMixed
                  ? undefined
                  : isGradient
                    ? {
                        background: `linear-gradient(to right, ${gradient.start.color}, ${gradient.end.color})`,
                      }
                    : { backgroundColor: text.color }
              }
            />
            <div className='flex items-center gap-0.5 text-sm font-normal text-(--content-neutral-strong)'>
              {colorIsMixed ? (
                <span className='text-(--content-neutral-medium)'>Mixed</span>
              ) : isGradient ? (
                <span>Gradient</span>
              ) : (
                <>
                  <span>#</span>
                  <span>{text.color.replace('#', '').toUpperCase()}</span>
                </>
              )}
            </div>
          </div>
          {!colorIsMixed && !isGradient ? (
            <>
              <div className='h-5 w-px bg-(--border-neutral-light)' />
              <span className='text-sm font-normal text-(--content-neutral-medium)'>
                {opacityIsMixed ? 'Mixed' : `${text.opacity}%`}
              </span>
            </>
          ) : null}
        </div>

        <ColorPickerPopover
          isOpen={isPickerOpen}
          triggerRef={anchorRef}
          headerTitle='Text color'
          color={text.color}
          opacity={text.opacity}
          initialMode={text.colorMode}
          gradientStart={gradient.start}
          gradientEnd={gradient.end}
          onColorChange={(color) => updateText({ color })}
          onOpacityChange={(opacity) => updateText({ opacity })}
          onGradientChange={(next: { start: GradientStop; end: GradientStop }) =>
            updateText({ gradient: { start: next.start, end: next.end } })
          }
          onModeChange={(mode: CrosswordColorMode) => updateText({ colorMode: mode })}
          onClose={() => setIsPickerOpen(false)}
        />
      </div>
    </PanelSection>
  );
}
