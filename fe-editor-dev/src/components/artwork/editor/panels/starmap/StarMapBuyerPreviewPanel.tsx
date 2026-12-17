'use client';

import type React from 'react';
import { useCallback, useMemo } from 'react';
import { Info } from 'lucide-react';
import { InfoBubble } from '@/components/artwork/editor/panels/image/InfoBubble';
import {
  type BuyerPreviewOrigin,
  useBuyerPreviewPlacement,
} from '@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement';
import { CONNECTOR_ANCHOR_ATTRIBUTE } from '@/hooks/artwork/editor/usePersonalizeConnector';
import {
  BUYER_PREVIEW_INFO_TEXT,
  BUYER_PREVIEW_STAGE_SIZE,
} from '@/constants/artworkPersonalize.constants';
import {
  applyStarMapTheme,
  type ResolvedStarMapTheme,
  resolveStarMapTheme,
} from '@makeit-pod/core/artwork/layers/starmap/engine/themes';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { StarMapDateField, StarMapLocationField } from './StarMapBuyerFields';
import StarMapPreviewImage from './StarMapPreviewImage';
import StarMapThemeThumb from './StarMapThemeThumb';
import { useStarMapPreviewFor, useStarMapStyleStore } from './starMapStyleStore';

const PREVIEW_STAR_MAP_SIZE = 180;
const PREVIEW_BOARD_GAP = 32;
const PREVIEW_TITLE_HEIGHT = 28;

function StarMapBuyerPreview({ layer }: { layer: ArtworkStarMapLayer }): React.ReactElement {
  const { personalize } = layer.starMap;
  const { dateLocationEnabled, styleEnabled, styles } = personalize;
  const themes = useMemo(
    () =>
      styles
        .map((id) => resolveStarMapTheme(personalize, id))
        .filter((theme): theme is ResolvedStarMapTheme => Boolean(theme)),
    [styles, personalize],
  );
  const previewThemeId = useStarMapPreviewFor(layer.id, 'previewThemeId');
  const date = useStarMapPreviewFor(layer.id, 'previewDate') ?? layer.starMap.selectedDate;
  const location = useStarMapPreviewFor(layer.id, 'previewLocation') ?? layer.starMap.location;
  const { preview, previewDateFor, previewLocationFor } = useStarMapStyleStore.getState();
  const previewLayer = useMemo(() => {
    const placed: ArtworkStarMapLayer = {
      ...layer,
      starMap: { ...layer.starMap, selectedDate: date, location },
    };
    const theme = styleEnabled ? themes.find(({ id }) => id === previewThemeId) : undefined;
    return theme ? applyStarMapTheme(placed, theme) : placed;
  }, [layer, styleEnabled, themes, previewThemeId, date, location]);

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex h-4 items-center gap-1 text-(--content-neutral-medium)'>
        <span className='t12-medium'>Buyer preview</span>
        <InfoBubble text={BUYER_PREVIEW_INFO_TEXT} width={320} placement='top'>
          <Info size={12} className='cursor-pointer' />
        </InfoBubble>
      </div>
      <aside
        aria-label='Buyer preview'
        data-panel
        data-canvas-wheel
        className='relative flex gap-4 rounded-2xl bg-(--background-common-surface) p-4'
      >
        <span className='absolute top-1/2 left-0' {...{ [CONNECTOR_ANCHOR_ATTRIBUTE]: '' }} />
        <div
          className='flex shrink-0 items-center justify-center rounded-2xl border border-(--border-neutral-light)'
          style={{ width: BUYER_PREVIEW_STAGE_SIZE, height: BUYER_PREVIEW_STAGE_SIZE }}
        >
          <StarMapPreviewImage layer={previewLayer} size={PREVIEW_STAR_MAP_SIZE} />
        </div>
        <div className='flex w-73 flex-col gap-6'>
          {dateLocationEnabled ? (
            <>
              <StarMapDateField value={date} onChange={(next) => previewDateFor(layer.id, next)} />
              <StarMapLocationField
                value={location}
                onChange={(next) => previewLocationFor(layer.id, next)}
              />
            </>
          ) : null}
          {styleEnabled ? (
            <div className='flex flex-col gap-2'>
              <span className='t12-medium text-(--content-neutral-medium)'>Style</span>
              <div className='flex flex-wrap gap-3'>
                {themes.map((theme) => (
                  <button
                    key={theme.id}
                    type='button'
                    aria-label={theme.name}
                    aria-pressed={theme.id === previewThemeId}
                    onClick={() => preview(layer.id, theme.id)}
                    className={`size-16 cursor-pointer overflow-hidden rounded-lg outline-none ${
                      theme.id === previewThemeId
                        ? 'border-(--content-neutral-strong)'
                        : 'border-(--border-neutral-light)'
                    }`}
                    style={{ borderWidth: 1.5 }}
                  >
                    <StarMapThemeThumb theme={theme} className='size-full' />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export default function StarMapBuyerPreviewPanel(): React.ReactElement | null {
  const { selectedLayoutId, selectedLayer } = useSelectedLayer('starmap');
  const layerY = selectedLayer?.yCoordinate ?? 0;
  const layerHeight = selectedLayer?.height ?? 0;
  // The card's middle level with the layer's, so the connector runs straight across.
  const origin = useCallback<BuyerPreviewOrigin>(
    (board, scale, frame) => ({
      x: board.xCoordinate + board.width + PREVIEW_BOARD_GAP * scale,
      y:
        board.yCoordinate +
        layerY +
        layerHeight / 2 -
        (PREVIEW_TITLE_HEIGHT + ((frame?.offsetHeight ?? 0) - PREVIEW_TITLE_HEIGHT) / 2) * scale,
    }),
    [layerY, layerHeight],
  );
  const { frameRef, onPointerDown } = useBuyerPreviewPlacement(selectedLayoutId ?? '', origin);

  if (!selectedLayer) return null;

  return (
    <div
      ref={frameRef}
      data-buyer-preview
      className='group/preview absolute top-0 left-0 z-10 origin-top-left cursor-grab touch-none select-none data-dragging:cursor-grabbing'
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
    >
      <StarMapBuyerPreview key={selectedLayer.id} layer={selectedLayer} />
    </div>
  );
}
