'use client';

import { useCallback, useState } from 'react';
import { EditImageAction } from '@/enums/storefront-settings.enum';

/** Pan step in px, and the zoom / rotation steps the toolbar applies. */
const MOVE_STEP = 12;
const SCALE_STEP = 0.1;
const ROTATE_STEP = 15;

/* Bounds keep the demo artwork inside its frame: below the floor it vanishes,
   above the ceiling it swamps the product shot. Exported because the pointer
   gestures clamp against the same range the toolbar does — two limits would
   let a drag reach a size the buttons refuse. */
export const MIN_SCALE = 0.5;
export const MAX_SCALE = 2;

export interface ImageEditTransform {
  offsetX: number;
  offsetY: number;
  scale: number;
  rotation: number;
}

/* Exported so the buyer-photo state can reset a saved transform to the same
   origin the live one starts from — two literals would be free to drift. */
export const INITIAL_TRANSFORM: ImageEditTransform = {
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  rotation: 0,
};

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * The width, in px, that a stored `offsetX` / `offsetY` is measured against.
 *
 * The pan is captured in the popup's own canvas, which is far wider than the
 * storefront's product frame — so replaying those pixels verbatim in the smaller
 * frame would place the photo further from centre, in proportion to how much the
 * two frames differ. `toCssTransform` divides by this to recover the pan as a
 * fraction of the frame, which every surface can then scale to its own size.
 *
 * Its exact value is not load-bearing: it cancels out as long as one constant is
 * used for both the capture and the replay. It is the popup canvas's authored
 * width so the toolbar's `MOVE_STEP` keeps its designed feel there — twelve px
 * per press at the size the design was drawn for.
 */
export const TRANSFORM_REFERENCE_WIDTH = 399;

/**
 * The selection frame's insets, as a fraction of the canvas — the `inset:
 * 12.3% 14.15%` in `image-edit-canvas.module.css`, which the storefront's
 * saved-photo layer repeats.
 *
 * Mirrored here because the pan bounds are derived from them: the gap between
 * the frame's edge and the canvas's is exactly how far the photo may travel
 * before it runs off the product shot, and that gap *is* the inset.
 */
const FRAME_INSET_X = 0.1415;
const FRAME_INSET_Y = 0.123;

/** The frame's own size, as a fraction of the canvas. */
const FRAME_WIDTH_RATIO = 1 - 2 * FRAME_INSET_X;

/**
 * How far the photo may travel from centre, in stored offset units.
 *
 * The buyer must be able to push the photo right up to the background's edge —
 * that is the whole point of a pan — so the bound is the distance from the
 * frame's edge to the canvas's, not an arbitrary fraction of the frame. The two
 * axes differ because the design's insets do.
 *
 * Scaled by `scale` because the offset is applied *before* it in the CSS
 * transform, so the browser multiplies the two: at 0.5× a stored offset moves
 * the photo half as far on screen, and the bound has to double to compensate or
 * a zoomed-out photo could never reach the edge it can plainly see.
 *
 * Expressed against `TRANSFORM_REFERENCE_WIDTH` (and, for both axes, the
 * frame's *width*) because that is the space offsets live in and the dimension
 * `toCssTransform`'s percentages resolve against.
 */
export function maxOffset(scale: number) {
  const perUnit = TRANSFORM_REFERENCE_WIDTH / FRAME_WIDTH_RATIO / Math.max(scale, MIN_SCALE);

  return {
    x: FRAME_INSET_X * perUnit,
    y: FRAME_INSET_Y * perUnit,
  };
}

/**
 * The transform as a CSS `transform` value, with the pan in frame-relative units.
 *
 * Shared by the editor canvas and the storefront's saved-photo layer so a
 * placement is replayed identically wherever it lands. The two frames are
 * different sizes — the popup's canvas is roughly half again the product
 * frame's width — but both are sized by the same percentage insets, so a pan
 * expressed as a percentage of the frame keeps the photo on the same spot of the
 * product in both.
 *
 * Percentages on `translate` resolve against the *element's own* box, which here
 * is exactly the frame the insets defined — so the conversion needs no
 * measurement and survives a resize with no JS.
 *
 * Order matters and matches what the editor writes: translate first, so the pan
 * is read in the frame's own axes rather than being multiplied by the current
 * zoom and turned by the current rotation.
 */
export function toCssTransform(transform: ImageEditTransform): string {
  const panX = (transform.offsetX / TRANSFORM_REFERENCE_WIDTH) * 100;
  const panY = (transform.offsetY / TRANSFORM_REFERENCE_WIDTH) * 100;

  return `translate(${panX}%, ${panY}%) rotate(${transform.rotation}deg) scale(${transform.scale})`;
}

/**
 * Applies one toolbar action to the current transform.
 *
 * Exported because the settings chain has more than one stage that a toolbar can
 * step: the `Edit image` modal's draft and the popup panel's own placement. Both
 * must move by identical steps and clamp to identical bounds, which a second
 * copy of this switch would not guarantee.
 */
export function reduceTransform(
  transform: ImageEditTransform,
  action: EditImageAction,
  /**
   * Fraction of a full step to apply, for the press-and-hold repeat.
   *
   * A held button fires many times a second, so it moves by a fraction of what
   * one deliberate click does — at `1` the two would be wildly different gestures
   * for the same control, and a brief hold would fling the image off the frame.
   */
  stepFactor = 1,
): ImageEditTransform {
  const move = MOVE_STEP * stepFactor;
  const zoom = SCALE_STEP * stepFactor;
  const rotate = ROTATE_STEP * stepFactor;
  /* The same reach a drag has — the buttons are the accessible route to the very
     same placements, so a bound on one and not the other would put states behind
     the pointer that the keyboard could not get to (and vice versa). */
  const max = maxOffset(transform.scale);

  switch (action) {
    case EditImageAction.MOVE_LEFT:
      return { ...transform, offsetX: clamp(transform.offsetX - move, -max.x, max.x) };
    case EditImageAction.MOVE_RIGHT:
      return { ...transform, offsetX: clamp(transform.offsetX + move, -max.x, max.x) };
    case EditImageAction.MOVE_UP:
      return { ...transform, offsetY: clamp(transform.offsetY - move, -max.y, max.y) };
    case EditImageAction.MOVE_DOWN:
      return { ...transform, offsetY: clamp(transform.offsetY + move, -max.y, max.y) };
    /* Zooming out widens the reachable area and zooming in narrows it, so the
       pan is re-clamped against the new scale — otherwise zooming in on an
       edge-parked photo would leave it beyond the bound, showing background
       past its edge with no way to drag back into range. */
    case EditImageAction.ZOOM_IN:
    case EditImageAction.ZOOM_OUT: {
      const scale = clamp(
        action === EditImageAction.ZOOM_IN ? transform.scale + zoom : transform.scale - zoom,
        MIN_SCALE,
        MAX_SCALE,
      );
      const bound = maxOffset(scale);

      return {
        ...transform,
        scale,
        offsetX: clamp(transform.offsetX, -bound.x, bound.x),
        offsetY: clamp(transform.offsetY, -bound.y, bound.y),
      };
    }
    case EditImageAction.ROTATE_CCW:
      return { ...transform, rotation: transform.rotation - rotate };
    case EditImageAction.ROTATE_CW:
      return { ...transform, rotation: transform.rotation + rotate };
    default:
      return transform;
  }
}

/**
 * Local pan / zoom / rotation state for the edit-image preview.
 *
 * Demo state only: it shows the merchant what the buyer's editing tools do and
 * is never persisted to settings, so it resets whenever the editor is closed.
 */
export function useImageEditTransform() {
  const [transform, setTransform] = useState<ImageEditTransform>(INITIAL_TRANSFORM);

  const applyAction = useCallback((action: EditImageAction, stepFactor?: number) => {
    setTransform((current) => reduceTransform(current, action, stepFactor));
  }, []);

  const resetTransform = useCallback(() => setTransform(INITIAL_TRANSFORM), []);

  /* Pointer gestures compute a whole transform per move rather than stepping,
     so they write it directly instead of going through `applyAction`. Takes an
     updater so a drag can read the latest value without re-subscribing. */
  const updateTransform = useCallback(
    (update: (current: ImageEditTransform) => ImageEditTransform) => {
      setTransform(update);
    },
    [],
  );

  return { transform, applyAction, resetTransform, updateTransform };
}
