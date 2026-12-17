'use client';

import { useCallback, useRef, useState } from 'react';
import {
  clamp,
  type ImageEditTransform,
  MAX_SCALE,
  maxOffset,
  MIN_SCALE,
  TRANSFORM_REFERENCE_WIDTH,
} from '@/hooks/useImageEditTransform';
import { EditGesture } from '@/enums/storefront-settings.enum';

interface GestureStart {
  gesture: EditGesture;
  pointerX: number;
  pointerY: number;
  transform: ImageEditTransform;
  /** Frame centre in viewport px — the origin both resize and rotate measure from. */
  centerX: number;
  centerY: number;
  /** Pointer distance / angle to that centre when the gesture began. */
  radius: number;
  angle: number;
}

const distance = (dx: number, dy: number) => Math.hypot(dx, dy);
const angleOf = (dx: number, dy: number) => (Math.atan2(dy, dx) * 180) / Math.PI;

export interface ImageEditPointerGesturesOptions {
  transform: ImageEditTransform;
  updateTransform: (update: (current: ImageEditTransform) => ImageEditTransform) => void;
  /**
   * Which gestures the storefront offers. A gesture whose tool is off never
   * starts, so a buyer cannot drag a transform whose toolbar buttons the
   * merchant has turned off.
   */
  allows: Record<EditGesture, boolean>;
}

/**
 * Direct-manipulation gestures for the artwork under edit.
 *
 * Drag the selection to pan it, a corner grip to scale it, or the badge above
 * it to rotate — the same three transforms the toolbar steps through, so both
 * routes stay clamped to one shared range.
 *
 * Uses pointer capture so a fast drag that leaves the element keeps tracking:
 * without it the gesture would stall the moment the cursor outran the box.
 */
export function useImageEditPointerGestures({
  transform,
  updateTransform,
  allows,
}: ImageEditPointerGesturesOptions) {
  const startRef = useRef<GestureStart | null>(null);
  const [activeGesture, setActiveGesture] = useState<EditGesture | null>(null);

  const beginGesture = useCallback(
    (event: React.PointerEvent<HTMLElement>, gesture: EditGesture) => {
      /* Refused before anything is captured or stored, so a disabled tool
         leaves no half-started gesture behind. */
      if (!allows[gesture]) return;

      /* The grips sit inside the draggable box, so a grip press would otherwise
         also start a move and the two would fight over the same pointer. */
      event.stopPropagation();
      /* Keeps the browser from treating the drag as a text selection or a
         native image drag, both of which abort the gesture mid-stroke. */
      event.preventDefault();

      /* The frame, not the grip, is the origin: scaling and rotation are both
         measured from the artwork's centre. */
      const frame = event.currentTarget.closest('[data-edit-frame]') ?? event.currentTarget;
      const rect = frame.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;

      startRef.current = {
        gesture,
        pointerX: event.clientX,
        pointerY: event.clientY,
        transform,
        centerX,
        centerY,
        radius: distance(dx, dy),
        angle: angleOf(dx, dy),
      };

      event.currentTarget.setPointerCapture(event.pointerId);
      setActiveGesture(gesture);
    },
    [transform, allows],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const start = startRef.current;
      if (!start) return;

      const base = start.transform;

      if (start.gesture === EditGesture.MOVE) {
        /* Bound to the frame so the artwork can never be dragged out of sight;
           measured per-move because the frame is percentage-sized. */
        const frame = event.currentTarget.closest('[data-edit-frame]') ?? event.currentTarget;
        const { width } = frame.getBoundingClientRect();
        /* The offset is stored against `TRANSFORM_REFERENCE_WIDTH`, not in screen
           pixels, so that the storefront frame can replay the same placement at
           its own smaller size. The pointer moves in screen pixels, so its delta
           is converted into that space before being added — without this, one
           dragged pixel would mean different things on frames of different
           widths, and the same drag would land elsewhere after a resize.

           A zero width means the frame is not laid out yet (jsdom, or a hidden
           parent); the drag has nothing meaningful to measure against, so it is
           left where it is rather than dividing by zero. */
        if (width === 0) return;
        const toReference = TRANSFORM_REFERENCE_WIDTH / width;
        /* Bounded so the photo can be pushed right to the background's edge but
           no further. Derived from the frame's insets and the current zoom, so
           the reachable area is the visible one at every scale. */
        const max = maxOffset(base.scale);

        updateTransform(() => ({
          ...base,
          offsetX: clamp(
            base.offsetX + (event.clientX - start.pointerX) * toReference,
            -max.x,
            max.x,
          ),
          offsetY: clamp(
            base.offsetY + (event.clientY - start.pointerY) * toReference,
            -max.y,
            max.y,
          ),
        }));
        return;
      }

      const dx = event.clientX - start.centerX;
      const dy = event.clientY - start.centerY;

      if (start.gesture === EditGesture.RESIZE) {
        /* Scale by how much further the pointer is from the centre than where
           it grabbed — dragging a corner outward enlarges, inward shrinks.
           A near-zero starting radius would divide the ratio to infinity. */
        if (start.radius < 1) return;
        const ratio = distance(dx, dy) / start.radius;
        const scale = clamp(base.scale * ratio, MIN_SCALE, MAX_SCALE);
        /* Zooming in narrows how far the photo may travel, so a placement made
           at a smaller scale is brought back inside the new bound — as with the
           toolbar's zoom, which re-clamps for the same reason. */
        const bound = maxOffset(scale);
        updateTransform(() => ({
          ...base,
          scale,
          offsetX: clamp(base.offsetX, -bound.x, bound.x),
          offsetY: clamp(base.offsetY, -bound.y, bound.y),
        }));
        return;
      }

      /* Rotate: the angle the pointer has swept around the centre. Left
         unwrapped, so passing 360° keeps turning rather than snapping back. */
      updateTransform(() => ({
        ...base,
        rotation: base.rotation + (angleOf(dx, dy) - start.angle),
      }));
    },
    [updateTransform],
  );

  const endGesture = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (!startRef.current) return;
    startRef.current = null;
    setActiveGesture(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  return { activeGesture, beginGesture, handlePointerMove, endGesture };
}
