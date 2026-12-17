'use client';

import { useMemo } from 'react';
import type { RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import type { SelectionRect } from '@/utils/artworkEditor.util';

/**
 * Screen-space gap kept between the floating layer toolbar and the selected layer.
 * Applied as a fixed screen-px offset (not scaled by zoom) in FloatingToolbarShell,
 * mirroring the layout selection toolbar so the gap looks identical at every zoom.
 */
export const TOOLBAR_GAP = 24;

export type FloatingToolbarAnchor = { screenX: number; screenY: number };

export type FloatingToolbarAnchorSource = Pick<
  RotatedRect,
  'x' | 'y' | 'width' | 'height' | 'rotation'
>;

/**
 * Axis-aligned bounding box of a (possibly rotated) rectangle — the smallest
 * AABB that fully contains the frame at `rotation`. Shared by the toolbar
 * anchor (top-most point of the rotated box) and the flip-below clamp (the
 * rect the toolbar must not cover).
 */
export function computeRotatedAabb(bounds: { width: number; height: number; rotation?: number }): {
  width: number;
  height: number;
} {
  const theta = ((bounds.rotation ?? 0) * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(theta));
  const absSin = Math.abs(Math.sin(theta));
  return {
    width: bounds.width * absCos + bounds.height * absSin,
    height: bounds.width * absSin + bounds.height * absCos,
  };
}

export function computeRotatedAabbRect(bounds: FloatingToolbarAnchorSource): SelectionRect {
  const { width, height } = computeRotatedAabb(bounds);
  return {
    x: bounds.x + bounds.width / 2 - width / 2,
    y: bounds.y + bounds.height / 2 - height / 2,
    width,
    height,
  };
}

/**
 * Compute a board-local center-top anchor for a floating toolbar that accounts for the
 * rotated bounding box of the selection. The anchor is the visually top-most point of the
 * rotated box — the screen-space gap to the layer is applied separately by the shell
 * (FloatingToolbarShell `extraY`), so it stays constant at every zoom.
 */
export function computeFloatingToolbarAnchor(
  bounds: FloatingToolbarAnchorSource,
): FloatingToolbarAnchor {
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  return {
    screenX: cx,
    screenY: cy - computeRotatedAabb(bounds).height / 2,
  };
}

/**
 * React hook wrapper around `computeFloatingToolbarAnchor`. Recomputes when the source
 * bounds or rotation changes.
 */
export function useFloatingToolbarAnchor(
  bounds: FloatingToolbarAnchorSource | null,
): FloatingToolbarAnchor | null {
  return useMemo(() => {
    if (!bounds) return null;
    return computeFloatingToolbarAnchor(bounds);
  }, [bounds]);
}
