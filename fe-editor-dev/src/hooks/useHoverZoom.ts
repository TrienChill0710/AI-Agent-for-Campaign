'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRafBatchedCallback } from '@/hooks/useRafBatchedCallback';

/** Spec §6: the lens magnifies the artwork to 2×. */
export const HOVER_ZOOM_SCALE = 2;

/**
 * Lens edge as a fraction of the frame. Figma `159:65201` draws a 214px lens
 * over a 399px frame; kept proportional so it holds at any preview width.
 */
export const HOVER_ZOOM_LENS_RATIO = 214 / 399;

/** Geometry the lens needs, all in pixels relative to the frame's top-left. */
export interface HoverZoomLens {
  /** Lens edge — it is square, per the design. */
  size: number;
  /** Lens offset inside the frame, already clamped to stay fully visible. */
  left: number;
  top: number;
  /** Magnified image size and offset, positioning the hovered point in view. */
  imageWidth: number;
  imageHeight: number;
  imageLeft: number;
  imageTop: number;
}

export interface HoverZoomState {
  /** True while the lens is up. */
  isZooming: boolean;
  /** `null` until the first pointer sample lands. */
  lens: HoverZoomLens | null;
  /** Spread onto the element that frames the image. */
  handlers: {
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerLeave: () => void;
  };
}

/** Keeps `value` within `[0, max]`. */
function clamp(value: number, max: number): number {
  return Math.min(max, Math.max(0, value));
}

/**
 * Computes the lens for a pointer at (`x`, `y`) within a `width` × `height`
 * frame. Exported for the tests, which assert the geometry directly.
 */
export function resolveLens(x: number, y: number, width: number, height: number): HoverZoomLens {
  /* Square, sized off the shorter edge so it still fits a non-square frame. */
  const size = Math.min(width, height) * HOVER_ZOOM_LENS_RATIO;

  /* Centred on the cursor, then clamped so the lens never hangs outside the
     frame — past the edge it would show blank space beside the artwork. The
     clamp moves the lens only; the magnified image below still tracks the raw
     pointer, so the cursor keeps pointing at what the lens shows. */
  const left = clamp(x - size / 2, Math.max(0, width - size));
  const top = clamp(y - size / 2, Math.max(0, height - size));

  const imageWidth = width * HOVER_ZOOM_SCALE;
  const imageHeight = height * HOVER_ZOOM_SCALE;

  /* Offset so the magnified copy of the hovered point lands under the cursor.
     The point sits at `x * SCALE` in the enlarged image and must appear at
     `x - left` inside the lens, so the image shifts by the difference. */
  const imageLeft = x - left - x * HOVER_ZOOM_SCALE;
  const imageTop = y - top - y * HOVER_ZOOM_SCALE;

  return { size, left, top, imageWidth, imageHeight, imageLeft, imageTop };
}

/**
 * Cursor-tracking magnifier lens for a framed image (Figma `159:65201`).
 *
 * Hovering raises a square lens above the artwork — its own layer, stacked
 * over the frame — holding a 2× copy of the image positioned so the hovered
 * region shows through. The artwork underneath is left untouched, which is
 * what separates this from scaling the image in place.
 *
 * Only fine pointers raise it. A touch "hover" fires a single pointerenter at
 * the tap point and no leave, which would strand the lens on screen with no
 * way to dismiss it; `Zoom on click` is the touch affordance instead.
 *
 * Pointer moves are coalesced to one update per frame — a raw pointermove can
 * fire several times per frame and each would re-render the preview.
 */
export function useHoverZoom(isEnabled: boolean): HoverZoomState {
  const [isZooming, setIsZooming] = useState(false);
  const [lens, setLens] = useState<HoverZoomLens | null>(null);

  /* Read once per gesture rather than per move: `getBoundingClientRect` in a
     pointermove handler forces layout on every sample. The frame cannot resize
     mid-hover — the sidebar is beside it, not over it — so the entry rect
     stays valid for the gesture. */
  const rectRef = useRef<DOMRect | null>(null);

  const { schedule, cancel } = useRafBatchedCallback((clientX: number, clientY: number) => {
    const rect = rectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    /* Clamped to the frame: the pointer can report a position just outside the
       box on the tick it leaves, which would otherwise throw the lens off. */
    const x = clamp(clientX - rect.left, rect.width);
    const y = clamp(clientY - rect.top, rect.height);
    setLens(resolveLens(x, y, rect.width, rect.height));
  });

  /* A pending frame that lands after the pointer is gone would re-raise the
     lens at a stale point. */
  useEffect(() => cancel, [cancel]);

  const stop = useCallback(() => {
    cancel();
    rectRef.current = null;
    setIsZooming(false);
    /* Dropped rather than held: the lens unmounts, so a stale position would
       only show as a flash at the old spot on the next hover. */
    setLens(null);
  }, [cancel]);

  /* Turning zoom off (or switching to a device that cannot zoom) while the
     pointer is still over the frame fires no pointerleave. */
  useEffect(() => {
    if (!isEnabled) stop();
  }, [isEnabled, stop]);

  const begin = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!isEnabled || event.pointerType !== 'mouse') return;
      rectRef.current = event.currentTarget.getBoundingClientRect();
      schedule(event.clientX, event.clientY);
      setIsZooming(true);
    },
    [isEnabled, schedule],
  );

  const track = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!rectRef.current) {
        /* The pointer can arrive without an enter — entering the frame while a
           button is held, or a device switching from touch to mouse. */
        begin(event);
        return;
      }
      schedule(event.clientX, event.clientY);
    },
    [begin, schedule],
  );

  return {
    isZooming: isEnabled && isZooming,
    lens,
    handlers: { onPointerEnter: begin, onPointerMove: track, onPointerLeave: stop },
  };
}
