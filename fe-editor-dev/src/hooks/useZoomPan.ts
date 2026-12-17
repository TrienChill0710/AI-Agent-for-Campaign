'use client';

import { useCallback, useRef, useState } from 'react';

export interface PanOffset {
  x: number;
  y: number;
}

const NO_OFFSET: PanOffset = { x: 0, y: 0 };

export interface ZoomPanState {
  /** Current pan, in px, to apply alongside the scale. */
  offset: PanOffset;
  /** True while a drag is in flight — drives the grabbing cursor. */
  isPanning: boolean;
  /** False at fit scale, where there is nothing hidden to pan to. */
  canPan: boolean;
  /** Spread onto the element that scales. */
  handlers: {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) => void;
  };
}

/** Keeps `value` within `±limit`. */
function clampToLimit(value: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(limit, Math.max(-limit, value));
}

/**
 * How far the image may travel from centre at a given scale.
 *
 * Scaling from the centre pushes half the overflow past each edge, so that
 * half is exactly the distance needed to bring the furthest hidden edge into
 * view — and no further, which would drag blank card into the frame.
 */
export function maxPanOffset(size: number, scale: number): number {
  return Math.max(0, (size * scale - size) / 2);
}

interface DragStart {
  pointerX: number;
  pointerY: number;
  offset: PanOffset;
  /** Unscaled layout size at grab time, which bounds the travel. */
  width: number;
  height: number;
}

/**
 * Drag-to-pan for a scaled image (spec §7.2).
 *
 * Zooming the enlarged view scales the artwork past the card that clips it, so
 * the edges fall outside. This drags the image within that overflow to bring
 * them back — clamped so a drag can always be undone by dragging the other way
 * and never exposes blank card.
 *
 * The offset resets whenever `scale` changes: the previous pan was clamped to
 * the old overflow, and zooming out would otherwise leave the image stranded
 * off-centre with card showing beside it.
 *
 * Uses pointer capture so a fast drag that outruns the image keeps tracking,
 * the same reason `useImageEditPointerGestures` does.
 */
export function useZoomPan(scale: number, fitScale: number): ZoomPanState {
  const [offset, setOffset] = useState<PanOffset>(NO_OFFSET);
  const [isPanning, setIsPanning] = useState(false);
  const startRef = useRef<DragStart | null>(null);

  const canPan = scale > fitScale;

  /* Re-centre on any scale change: the pan was clamped to the old overflow, so
     carrying it into a smaller one would strand the artwork off-centre with
     blank card beside it. Keyed off `scale` rather than done in the zoom
     handlers so every route through a zoom change stays in sync.

     Reset during render, not in an effect — it is state derived from `scale`,
     so there is nothing to sync after paint, and this avoids the extra
     re-render pass an effect would add. Matches `StorefrontPreviewPane`, which
     resets its own derived open-state the same way. */
  const [lastScale, setLastScale] = useState(scale);
  if (lastScale !== scale) {
    setLastScale(scale);
    setOffset(NO_OFFSET);
    setIsPanning(false);
    startRef.current = null;
  }

  const begin = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!canPan) return;
      /* Otherwise the browser starts a native image drag, which kills the
         gesture mid-stroke and leaves a ghost image following the cursor. */
      event.preventDefault();

      /* `offsetWidth/Height` rather than `getBoundingClientRect`: the element
         carries the scale transform, so the rect reports the *painted* box while
         these report the layout box the overflow is measured against. */
      const { offsetWidth, offsetHeight } = event.currentTarget;
      startRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        offset,
        width: offsetWidth,
        height: offsetHeight,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsPanning(true);
    },
    [canPan, offset],
  );

  const move = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const start = startRef.current;
      if (!start) return;

      setOffset({
        x: clampToLimit(
          start.offset.x + (event.clientX - start.pointerX),
          maxPanOffset(start.width, scale),
        ),
        y: clampToLimit(
          start.offset.y + (event.clientY - start.pointerY),
          maxPanOffset(start.height, scale),
        ),
      });
    },
    [scale],
  );

  const end = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (!startRef.current) return;
    startRef.current = null;
    setIsPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  return {
    offset,
    isPanning,
    canPan,
    handlers: {
      onPointerDown: begin,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}
