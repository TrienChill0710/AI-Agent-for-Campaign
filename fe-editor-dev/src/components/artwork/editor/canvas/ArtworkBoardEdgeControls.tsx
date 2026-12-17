'use client';

import { Plus } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import {
  ARTWORK_EDGE_BUTTON_CLASSES,
  ARTWORK_LAYOUT_DIRECTIONS,
  KNOT_SIZE,
} from '@/constants/artworkEditor.constants';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useAddLayoutOnboardingStore } from '@/stores/addLayoutOnboardingStore';
import type { ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

const HOVER_ONBOARDING_DELAY_MS = 300;

type ArtworkBoardEdgeControlsProps = {
  board: ArtworkLayoutItem;
  blockedDirections: Set<ArtworkLayoutDirection>;
  isActive: boolean;
  isLayerDragging: boolean;
  hoverEdge: ArtworkLayoutDirection | null;
  isBoardHovered: boolean;
  hoveredButton: ArtworkLayoutDirection | null;
  zoom: number;
  onHoveredButtonChange: (direction: ArtworkLayoutDirection | null) => void;
  onCreateLayout: (layoutId: string, direction: ArtworkLayoutDirection) => void;
  onPreviewLayout: (board: ArtworkLayoutItem, direction: ArtworkLayoutDirection) => void;
  onClearPreviewLayout: () => void;
};

/**
 * CSS position that centres the button on its board edge, nudged 1 on-screen px outward.
 */
function getEdgePosition(
  direction: ArtworkLayoutDirection,
  inverseZoom: number,
): React.CSSProperties {
  const position = -KNOT_SIZE / 2 - inverseZoom;
  switch (direction) {
    case 'top':
      return { top: position };
    case 'bottom':
      return { bottom: position };
    case 'left':
      return { left: position };
    case 'right':
      return { right: position };
  }
}

/** The add-layout edge buttons (one per unblocked direction). Visible while hovering the board or near one of its edges. */
export default function ArtworkBoardEdgeControls({
  board,
  blockedDirections,
  isActive,
  isLayerDragging,
  hoverEdge,
  isBoardHovered,
  hoveredButton,
  zoom,
  onHoveredButtonChange,
  onCreateLayout,
  onPreviewLayout,
  onClearPreviewLayout,
}: ArtworkBoardEdgeControlsProps) {
  const onboardingTimerRef = useRef<number | null>(null);
  const clearOnboardingTimer = useCallback(() => {
    if (onboardingTimerRef.current === null) return;
    window.clearTimeout(onboardingTimerRef.current);
    onboardingTimerRef.current = null;
  }, []);
  useEffect(() => clearOnboardingTimer, [clearOnboardingTimer]);

  const shouldRender =
    isActive || ((isBoardHovered || !!hoverEdge || !!hoveredButton) && !isLayerDragging);
  if (!shouldRender) return null;

  const inverseZoom = zoom > 0 ? 1 / zoom : 1;

  return (
    <div
      className='pointer-events-none absolute left-16 top-16'
      style={{ width: board.width, height: board.height }}
    >
      {ARTWORK_LAYOUT_DIRECTIONS.map((direction) => {
        if (blockedDirections.has(direction)) return null;
        const isHovered = hoveredButton === direction;
        const position = getEdgePosition(direction, inverseZoom);
        const isVisible =
          (isBoardHovered || hoverEdge === direction || isHovered) && !isLayerDragging;
        return (
          <button
            key={direction}
            data-edge-button
            type='button'
            aria-label='Add layout'
            className={`${ARTWORK_EDGE_BUTTON_CLASSES[direction]} flex items-center justify-center rounded-full shadow-(--effect-elevation-bottom-100) ${
              isHovered
                ? 'bg-(--background-info-default) text-white'
                : 'bg-(--background-white-default) text-(--content-neutral-medium)'
            }`}
            style={{
              ...position,
              opacity: isVisible ? 1 : 0,
              pointerEvents: isVisible ? 'auto' : 'none',
              transition: 'opacity 150ms ease, background-color 150ms ease, color 150ms ease',
              // Dolly Zoom — keep knot at constant on-screen size at any zoom.
              transform: `scale(${inverseZoom})`,
              transformOrigin: 'center',
            }}
            onClick={(e) => {
              e.stopPropagation();
              clearOnboardingTimer();
              onHoveredButtonChange(null);
              onCreateLayout(board.id, direction);
              onClearPreviewLayout();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerEnter={() => {
              onHoveredButtonChange(direction);
              onPreviewLayout(board, direction);
              clearOnboardingTimer();
              onboardingTimerRef.current = window.setTimeout(() => {
                onboardingTimerRef.current = null;
                useAddLayoutOnboardingStore.getState().requestHoverOnboarding();
              }, HOVER_ONBOARDING_DELAY_MS);
            }}
            onPointerLeave={() => {
              clearOnboardingTimer();
              onHoveredButtonChange(null);
              onClearPreviewLayout();
            }}
          >
            <Plus size={24} />
          </button>
        );
      })}
    </div>
  );
}
