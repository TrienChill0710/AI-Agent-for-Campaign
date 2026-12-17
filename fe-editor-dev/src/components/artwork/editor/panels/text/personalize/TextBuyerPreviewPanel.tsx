'use client';

import type React from 'react';
import { useMemo } from 'react';
import BuyerPreviewCard from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import {
  BuyerPreviewOptionGrid,
  BuyerPreviewOptionHint,
} from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewOption';
import { resolvePreviewLayers } from '@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers';
import { useBuyerPreviewPlacement } from '@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement';
import Select, { SelectItem } from '@/components/system/Select/Select';
import TextField from '@/components/system/TextField/TextField';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import { useSelectedArtworkTextLayer } from '@/hooks/artwork/editor/useSelectedArtworkTextLayer';
import { ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import { getFontEntry, registerFont } from '@/stores/artwork/fontRegistryStore';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { FontPickerItem } from '../fonts/useFontPickerData';
import {
  TextPreviewColorOption,
  TextPreviewOptions,
  TextPreviewPatternOption,
  TextPreviewSkeleton,
} from './TextBuyerPreviewOptions';
import { useTextBuyerPreviewState } from './useTextBuyerPreviewState';

function TextBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkTextLayer;
}): React.ReactElement {
  const { label, setLabel, previewLayer, fonts, colors, patterns } =
    useTextBuyerPreviewState(layer);
  const previewLayers = useMemo(
    () => resolvePreviewLayers(layout, previewLayer),
    [layout, previewLayer],
  );

  const pickFont = (family: string) => {
    const item = fonts.items.find((font) => font.family === family);
    if (!item) return;
    if (item.entry && !getFontEntry(item.family)) registerFont(item.entry);
    void ensureCssFontFace(item.family, layer.font.weight).catch(() => {});
    fonts.pick(item);
  };

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />

      <TextPreviewOptions>
        <TextField size='xs' label='Label' value={label} onChange={setLabel} />

        {fonts.isEnabled ? (
          <Select
            label='Font'
            placeholder={getFontFamilyLabel(layer.font.family)}
            className='w-full!'
            selectedKey={(fonts.picked as FontPickerItem | null)?.family ?? null}
            onSelectionChange={(key) => pickFont(String(key))}
          >
            {fonts.items.map((font) => (
              <SelectItem key={font.family} id={font.family}>
                {getFontFamilyLabel(font.family)}
              </SelectItem>
            ))}
          </Select>
        ) : null}

        {colors.isEnabled ? (
          <BuyerPreviewOptionGrid label='Color'>
            {colors.isLoading ? (
              <TextPreviewSkeleton />
            ) : colors.items.length === 0 ? (
              <BuyerPreviewOptionHint text='No collections selected' />
            ) : (
              colors.items.map((hex) => (
                <TextPreviewColorOption
                  key={hex}
                  color={hex}
                  isSelected={hex === colors.picked}
                  onPress={() => colors.pick(hex)}
                />
              ))
            )}
          </BuyerPreviewOptionGrid>
        ) : null}

        {patterns.isEnabled ? (
          <BuyerPreviewOptionGrid label='Pattern'>
            {patterns.isLoading ? (
              <TextPreviewSkeleton />
            ) : patterns.items.length === 0 ? (
              <BuyerPreviewOptionHint text='No collections selected' />
            ) : (
              patterns.items.map((pattern) => (
                <TextPreviewPatternOption
                  key={pattern.id}
                  src={pattern.src}
                  label={pattern.name}
                  isSelected={pattern.id === patterns.picked?.id}
                  onPress={() => patterns.pick(pattern)}
                />
              ))
            )}
          </BuyerPreviewOptionGrid>
        ) : null}
      </TextPreviewOptions>
    </BuyerPreviewCard>
  );
}

export default function TextBuyerPreviewPanel(): React.ReactElement | null {
  const { selectedLayoutId, selectedTextLayer } = useSelectedArtworkTextLayer();
  const layout = useArtworkEditorStore(
    (s) => s.layoutItems.find((item) => item.id === selectedLayoutId) ?? null,
  );
  const { frameRef, onPointerDown } = useBuyerPreviewPlacement(selectedLayoutId ?? '');
  if (!layout || !selectedTextLayer) return null;

  return (
    <div
      ref={frameRef}
      data-buyer-preview
      className='group/preview absolute top-0 left-0 z-10 origin-top-left cursor-grab touch-none select-none data-dragging:cursor-grabbing'
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
    >
      <TextBuyerPreview key={selectedTextLayer.id} layout={layout} layer={selectedTextLayer} />
    </div>
  );
}
