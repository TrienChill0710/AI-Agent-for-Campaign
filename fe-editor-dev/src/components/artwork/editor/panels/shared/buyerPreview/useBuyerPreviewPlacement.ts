'use client';

import { SPACE_PAN_ATTRIBUTE } from '@/hooks/artwork/editor/useArtworkLayout';
import type React from 'react';
import { useCallback, useLayoutEffect, useRef } from 'react';
import {
  BUYER_PREVIEW_BOARD_GAP,
  BUYER_PREVIEW_MOVE_EVENT,
  BUYER_PREVIEW_REFERENCE_LAYOUT_HEIGHT,
} from '@/constants/artworkPersonalize.constants';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function resolveBuyerPreviewScale(layout: { height: number }): number {
  return Math.max(layout.height, 1) / BUYER_PREVIEW_REFERENCE_LAYOUT_HEIGHT;
}

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [role="tab"]';

type Board = { xCoordinate: number; yCoordinate: number; width: number; height: number };

/** Where the preview opens, in canvas units; the default sits beside the board's top. */
export type BuyerPreviewOrigin = (
  board: Board,
  scale: number,
  frame: HTMLDivElement | null,
) => { x: number; y: number };

const besideBoardTop: BuyerPreviewOrigin = (board, scale) => ({
  x: board.xCoordinate + board.width + BUYER_PREVIEW_BOARD_GAP * scale,
  y: board.yCoordinate,
});

export function useBuyerPreviewPlacement(
  layoutId: string,
  origin: BuyerPreviewOrigin = besideBoardTop,
): {
  frameRef: React.RefObject<HTMLDivElement | null>;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
} {
  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const store = useArtworkEditorStore.getState();
    const board = store.layoutItems.find((item) => item.id === layoutId);
    if (board) {
      store.setBuyerPreviewOrigin(origin(board, resolveBuyerPreviewScale(board), frameRef.current));
    }
    return () => useArtworkEditorStore.getState().setBuyerPreviewOrigin(null);
  }, [layoutId, origin]);

  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const apply = useCallback(() => {
    const frame = frameRef.current;
    const { camera, buyerPreviewOrigin, layoutItems } = useArtworkEditorStore.getState();
    const origin = dragOriginRef.current ?? buyerPreviewOrigin;
    const board = layoutItems.find((item) => item.id === layoutId);
    if (!frame || !origin || !board) return;
    const x = camera.x + origin.x * camera.zoom;
    const y = camera.y + origin.y * camera.zoom;
    const scale = camera.zoom * resolveBuyerPreviewScale(board);
    frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }, [layoutId]);

  useLayoutEffect(() => {
    apply();
    return useArtworkEditorStore.subscribe((state, previous) => {
      if (
        state.camera !== previous.camera ||
        state.buyerPreviewOrigin !== previous.buyerPreviewOrigin ||
        state.layoutItems !== previous.layoutItems
      ) {
        apply();
      }
    });
  }, [apply]);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const { camera, buyerPreviewOrigin, activeTool } = useArtworkEditorStore.getState();
      const pansCanvas =
        event.button === 1 ||
        activeTool === 'hand' ||
        Boolean(event.currentTarget.closest(`[${SPACE_PAN_ATTRIBUTE}]`));
      if (pansCanvas) return;
      event.stopPropagation();
      if (event.button !== 0 || (event.target as Element).closest(INTERACTIVE_SELECTOR)) return;
      if (!buyerPreviewOrigin) return;
      const frame = event.currentTarget;
      const startX = event.clientX;
      const startY = event.clientY;
      const zoom = camera.zoom;
      frame.setPointerCapture(event.pointerId);
      frame.dataset.dragging = '';
      const move = (next: PointerEvent) => {
        dragOriginRef.current = {
          x: buyerPreviewOrigin.x + (next.clientX - startX) / zoom,
          y: buyerPreviewOrigin.y + (next.clientY - startY) / zoom,
        };
        apply();
        window.dispatchEvent(new Event(BUYER_PREVIEW_MOVE_EVENT));
      };
      const end = () => {
        delete frame.dataset.dragging;
        frame.removeEventListener('pointermove', move);
        frame.removeEventListener('pointerup', end);
        frame.removeEventListener('pointercancel', end);
        const origin = dragOriginRef.current;
        dragOriginRef.current = null;
        if (origin) useArtworkEditorStore.getState().setBuyerPreviewOrigin(origin);
      };
      frame.addEventListener('pointermove', move);
      frame.addEventListener('pointerup', end);
      frame.addEventListener('pointercancel', end);
    },
    [apply],
  );

  return { frameRef, onPointerDown };
}
