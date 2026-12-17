'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ChevronDownIcon from '@/assets/icons/chevron-down-12.svg';
import ChevronLeftIcon from '@/assets/icons/chevron-left-16.svg';
import ChevronRightIcon from '@/assets/icons/chevron-right-16.svg';
import FloatingToolbarShell from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import { getLayerName } from '@/components/artwork/editor/panels/presets/layer/layerName';
import { LayerThumbnail } from '@/components/artwork/editor/panels/presets/layer/LayerThumbnail';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import {
  BUYER_PREVIEW_FRAME_SELECTOR,
  BUYER_PREVIEW_MOVE_EVENT,
  PERSONALIZE_SWITCHER_GAP,
  PERSONALIZE_SWITCHER_LABEL_HEIGHT,
} from '@/constants/artworkPersonalize.constants';
import { resolveBuyerPreviewScale } from '@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement';
import IconButton from '@/components/system/IconButton/IconButton';
import Popover from '@/components/system/Popover/Popover';
import { useFloatingToolbarAnchor } from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import { usePersonalizeLayerSwitch } from '@/hooks/artwork/editor/usePersonalizeLayerSwitch';
import type { LayerSiblings } from '@/lib/artwork/layerName';
import { toBoardRect } from '@/lib/artwork/layerOutOfView';
import { TOOLBAR_VIEWPORT_MARGIN, type ToolbarSelectionRect } from '@/lib/artwork/toolbarClamp';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

const SWITCHER_GAP = PERSONALIZE_SWITCHER_GAP;
const LABEL_HEIGHT = PERSONALIZE_SWITCHER_LABEL_HEIGHT;
const CLAMP_MARGIN = { top: TOOLBAR_VIEWPORT_MARGIN.top + LABEL_HEIGHT };

function readBuyerPreviewRects(board: { height: number }): ToolbarSelectionRect[] {
  const frame = document.querySelector<HTMLElement>(BUYER_PREVIEW_FRAME_SELECTOR);
  if (!frame) return [];
  const { camera, buyerPreviewOrigin } = useArtworkEditorStore.getState();
  if (!buyerPreviewOrigin || 'dragging' in frame.dataset) {
    const rect = frame.getBoundingClientRect();
    return [{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }];
  }
  const viewport = frame.offsetParent?.getBoundingClientRect();
  const scale = camera.zoom * resolveBuyerPreviewScale(board);
  return [
    {
      left: (viewport?.left ?? 0) + camera.x + buyerPreviewOrigin.x * camera.zoom,
      top: (viewport?.top ?? 0) + camera.y + buyerPreviewOrigin.y * camera.zoom,
      width: frame.offsetWidth * scale,
      height: frame.offsetHeight * scale,
    },
  ];
}

function LayerLabel({
  layer,
  boardLayers,
}: {
  layer: SelectableArtworkLayer;
  boardLayers: LayerSiblings;
}): React.ReactElement {
  const SwitcherIcon = layerUIOf(layer)?.personalize?.SwitcherIcon as
    | React.ComponentType<{ layer: SelectableArtworkLayer }>
    | undefined;
  return (
    <span className='flex min-w-0 flex-1 items-center gap-1'>
      {SwitcherIcon ? <SwitcherIcon layer={layer} /> : <LayerThumbnail layer={layer} size='sm' />}
      <span className='t12-regular min-w-0 flex-1 truncate p-1 text-left text-(--content-neutral-strong)'>
        {getLayerName(layer, boardLayers)}
      </span>
    </span>
  );
}

export default function PersonalizeLayerSwitcher({
  board,
  layerId,
}: {
  board: ArtworkLayoutItem;
  layerId: string;
}): React.ReactElement | null {
  const { layers, index, current, selectAt, selectPrev, selectNext, hoverLayer } =
    usePersonalizeLayerSwitch(board, layerId);
  const [isOpen, setIsOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const bounds = useMemo(() => ({ ...toBoardRect(board), rotation: 0 }), [board]);
  const anchor = useFloatingToolbarAnchor(bounds);
  const buyerPreviewOrigin = useArtworkEditorStore((s) => s.buyerPreviewOrigin);
  const getObstacles = useCallback(() => readBuyerPreviewRects(board), [board]);

  useEffect(() => {
    if (!isOpen) hoverLayer(null);
  }, [isOpen, hoverLayer]);
  useEffect(() => () => hoverLayer(null), [hoverLayer]);

  if (!current || !anchor) return null;
  const canCycle = layers.length > 1;

  return (
    <FloatingToolbarShell
      anchor={anchor}
      toolbarRef={toolbarRef}
      visible
      selectionBounds={bounds}
      flipGapScreen={SWITCHER_GAP + LABEL_HEIGHT}
      gapScreen={SWITCHER_GAP}
      sideGapScreen={SWITCHER_GAP}
      extentTopScreen={LABEL_HEIGHT}
      getObstacles={getObstacles}
      repositionEvent={BUYER_PREVIEW_MOVE_EVENT}
      repositionKey={buyerPreviewOrigin}
      clampMargin={CLAMP_MARGIN}
    >
      <div className='relative flex items-center gap-2' data-panel>
        <span className='t12-medium absolute -top-6 left-9 text-(--content-neutral-medium)'>
          Layer
        </span>
        <div className='flex rounded-xl bg-(--background-common-surface) p-0.5 shadow-(--shadow-option-preview)'>
          <IconButton
            size='24'
            icon={<ChevronLeftIcon className='size-4 text-(--content-neutral-medium)' />}
            aria-label='Previous layer'
            isDisabled={!canCycle}
            onPress={selectPrev}
            className='rounded-lg!'
          />
        </div>
        <button
          ref={triggerRef}
          type='button'
          aria-haspopup='listbox'
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
          className='shadow-(--shadow-option-preview) flex h-8 w-51.5 cursor-pointer items-center gap-2 rounded-lg bg-(--background-common-surface) px-2 py-1'
        >
          <LayerLabel layer={current} boardLayers={board.layers} />
          <span className='flex shrink-0 p-0.5'>
            <ChevronDownIcon className='size-3 text-(--content-neutral-medium)' />
          </span>
        </button>
        <div className='flex rounded-xl bg-(--background-common-surface) p-0.5 shadow-(--shadow-option-preview)'>
          <IconButton
            size='24'
            icon={<ChevronRightIcon className='size-4 text-(--content-neutral-medium)' />}
            aria-label='Next layer'
            isDisabled={!canCycle}
            onPress={selectNext}
            className='rounded-lg!'
          />
        </div>
      </div>
      <Popover
        isOpen={isOpen}
        isNonModal
        triggerRef={triggerRef}
        placement='bottom start'
        offset={4}
        onOpenChange={(open) => {
          if (!open) setIsOpen(false);
        }}
        className='rounded-xl! border-0! shadow-(--effect-elevation-bottom-100)!'
      >
        <div
          data-panel
          role='listbox'
          className='flex max-h-80 w-51.5 flex-col gap-1 overflow-y-auto p-2'
        >
          {layers.map((layer, layerIndex) => (
            <button
              key={layer.id}
              type='button'
              role='option'
              aria-selected={layerIndex === index}
              onMouseEnter={() => hoverLayer(layer.id)}
              onMouseLeave={() => hoverLayer(null)}
              onClick={() => {
                selectAt(layerIndex);
                setIsOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 transition-colors ${
                layerIndex === index
                  ? 'bg-(--background-neutral-light)'
                  : 'hover:bg-(--background-neutral-light)'
              }`}
            >
              <LayerLabel layer={layer} boardLayers={board.layers} />
            </button>
          ))}
        </div>
      </Popover>
    </FloatingToolbarShell>
  );
}
