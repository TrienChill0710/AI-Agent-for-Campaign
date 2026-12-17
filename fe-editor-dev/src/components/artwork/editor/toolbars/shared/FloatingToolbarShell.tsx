'use client';

import type React from 'react';
import { createPortal } from 'react-dom';

import { useImperativeCameraPosition } from '@/hooks/artwork/editor/useImperativeCameraPosition';
import {
  TOOLBAR_GAP,
  type FloatingToolbarAnchor,
} from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import { useViewportBounds } from '@/components/artwork/editor/canvas/ViewportBoundsContext';
import type { ToolbarMargin, ToolbarSelectionRect } from '@/lib/artwork/toolbarClamp';
import type { SelectionRect } from '@/utils/artworkEditor.util';

export type { FloatingToolbarAnchor };

type FloatingToolbarShellProps = {
  anchor: FloatingToolbarAnchor;
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
  visible: boolean;
  /**
   * Board-local rect of the selected layer the toolbar must not cover. When the
   * clamped toolbar would land on top of it, the shell flips below the layer
   * instead (mirror placement with `flipGapScreen` clearance).
   */
  selectionBounds?: SelectionRect | null;
  /** Screen-space gap kept under the selection when the toolbar flips below it. */
  flipGapScreen?: number;
  /** Screen-space gap kept above the anchor (default `TOOLBAR_GAP`). */
  gapScreen?: number;
  /** When set, a toolbar that fits neither above nor below the selection moves beside it, keeping this screen-space gap. */
  sideGapScreen?: number;
  /** Height of content drawn above the toolbar's box (a floating label) that must not cover the selection either. */
  extentTopScreen?: number;
  /** Other screen-space rects the toolbar must not cover. */
  getObstacles?: () => ToolbarSelectionRect[];
  /** Window event that re-runs the placement (an obstacle moved without the camera changing). */
  repositionEvent?: string;
  /** Re-runs the placement whenever it changes. */
  repositionKey?: unknown;
  /** Overrides for the chrome-safe clamp insets. */
  clampMargin?: Partial<ToolbarMargin>;
};

/**
 * Shared wrapper for all artwork floating toolbars (mesh warp, image placeholder/dynamic,
 * object/group). Renders through a portal with fixed positioning so it escapes any clipping
 * from the canvas wrapper. Applies the camera transform to a board-local anchor and tracks
 * live drag via the `--drag-dx/dy` CSS variables set on the same ref.
 *
 * Camera x/y are applied imperatively (via `useImperativeCameraPosition`) so panning does
 * NOT re-render this toolbar. Only `camera.zoom` remains a React subscription because the
 * `--camera-zoom` CSS variable needs to update on zoom.
 *
 * The anchor is clamped to the visible canvas viewport in the same imperative pass, so the
 * toolbar stays fully visible (pinned flush to the nearest edge) when the anchored layer is
 * panned or zoomed off-screen. When `selectionBounds` is provided, a clamped toolbar that
 * would cover the layer is flipped below it instead.
 */
export default function FloatingToolbarShell({
  anchor,
  toolbarRef,
  children,
  visible,
  selectionBounds,
  flipGapScreen,
  gapScreen = TOOLBAR_GAP,
  sideGapScreen,
  extentTopScreen,
  getObstacles,
  repositionEvent,
  repositionKey,
  clampMargin,
}: FloatingToolbarShellProps): React.ReactElement | null {
  const { getViewportRect } = useViewportBounds();
  const { setPositionEl, cameraZoom } = useImperativeCameraPosition(
    anchor.screenX,
    anchor.screenY,
    0,
    // Screen-space gap (NOT scaled by zoom), mirroring the layout selection toolbar so
    // the toolbar keeps a constant distance from the layer at every zoom level.
    -gapScreen,
    {
      getViewportRect,
      mode: 'shell',
      selection: selectionBounds,
      flipGapScreen,
      sideGapScreen,
      extentTopScreen,
      getObstacles,
      repositionEvent,
      repositionKey,
      margin: clampMargin,
    },
  );

  if (!visible) return null;

  return createPortal(
    <div
      ref={(node) => {
        setPositionEl(node);
        if (toolbarRef) toolbarRef.current = node;
      }}
      className='pointer-events-auto fixed z-10'
      style={
        {
          // The drag delta is stored in board-local pixels; the shell applies camera zoom
          // so the toolbar follows the layer visually at the current zoom level.
          transform:
            'translate(calc(var(--drag-dx, 0px) * var(--camera-zoom, 1)), calc(var(--drag-dy, 0px) * var(--camera-zoom, 1))) translateX(-50%) translateY(-100%)',
          '--camera-zoom': cameraZoom,
        } as React.CSSProperties
      }
      onPointerDown={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  );
}
