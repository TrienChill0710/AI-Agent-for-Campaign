'use client';

import type React from 'react';
import { useEffect, useRef } from 'react';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';
import { BUYER_PREVIEW_STAGE_SIZE } from '@/constants/artworkPersonalize.constants';
import { CONNECTOR_ANCHOR_ATTRIBUTE } from '@/hooks/artwork/editor/usePersonalizeConnector';
import { getTransparencyPattern } from '@/lib/artwork/transparencyPattern';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { resolveBuyerPreviewStageSize } from './buyerPreviewStageSize';
import { useBakedBuyerPreview } from './useBakedBuyerPreview';
import { useMountAfterCameraSettles } from './useMountAfterCameraSettles';

/** Checkerboard cells of a transparent board, in CSS px (the editor canvas shows ~10). */
const TRANSPARENCY_CELL_CSS_PX = 8;

function paintPreview(
  target: HTMLCanvasElement,
  baked: HTMLCanvasElement,
  isTransparent: boolean,
  pixelRatio: number,
  width: number,
  height: number,
): void {
  const ctx = target.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  const pattern = isTransparent ? getTransparencyPattern() : null;
  const fill = pattern ? ctx.createPattern(pattern, 'repeat') : null;
  if (pattern && fill) {
    const scale = (TRANSPARENCY_CELL_CSS_PX * 2 * pixelRatio) / pattern.width;
    fill.setTransform(new DOMMatrix().scale(scale));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(baked, 0, 0, width, height);
}

/**
 * The board the buyer sees, with the layer in Personalize mode swapped for the buyer's
 * choice: baked and painted by core (`useBakedBuyerPreview`), as the render server and the
 * campaign preview draw it, instead of a second editor canvas. The sized frame (connector
 * anchor, camera fit) mounts at once; the first bake waits until the enter animation ends,
 * with a skeleton until it lands. A failed bake says so and keeps any earlier picture.
 */
export default function BuyerPreviewLayoutStage({
  layout,
  layers,
  size = BUYER_PREVIEW_STAGE_SIZE,
}: {
  layout: ArtworkLayoutItem;
  layers: ArtworkPersistedLayer[];
  size?: number;
}): React.ReactElement {
  const { width, height } = resolveBuyerPreviewStageSize(layout, size);
  const pixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const pixelWidth = Math.max(1, Math.round(width * pixelRatio));
  const pixelHeight = Math.max(1, Math.round(height * pixelRatio));
  const isReady = useMountAfterCameraSettles();
  const { canvas: baked, hasError } = useBakedBuyerPreview(
    layout,
    layers,
    { width: pixelWidth, height: pixelHeight },
    isReady,
  );
  const isTransparent = (layout.background ?? DEFAULT_LAYOUT_BACKGROUND).mode === 'transparent';
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvasRef.current;
    if (!target || !baked) return;
    paintPreview(target, baked, isTransparent, pixelRatio, pixelWidth, pixelHeight);
  }, [baked, isTransparent, pixelRatio, pixelWidth, pixelHeight]);

  return (
    <div
      {...{ [CONNECTOR_ANCHOR_ATTRIBUTE]: '' }}
      className='relative shrink-0 overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      style={{ width, height }}
    >
      <canvas
        ref={canvasRef}
        width={pixelWidth}
        height={pixelHeight}
        className='block size-full'
        aria-hidden
      />
      {baked || hasError ? null : <SkeletonBlock className='absolute inset-0 rounded-none' />}
      {hasError ? (
        <p
          role='status'
          className={`absolute inset-x-0 flex justify-center px-3 ${baked ? 'bottom-3' : 'inset-y-0 items-center'}`}
        >
          <span className='t12-medium rounded-md bg-(--background-common-surface) px-2 py-1 text-(--content-neutral-light)'>
            {baked ? "Preview couldn't update" : "Preview couldn't be drawn"}
          </span>
        </p>
      ) : null}
    </div>
  );
}
