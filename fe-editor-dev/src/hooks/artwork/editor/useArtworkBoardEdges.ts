'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayoutDirection } from '@/stores/artworkEditorStore';
/** On-screen distance (px) outside the board border that counts as hovering the edge. */
const EDGE_BAND_SCREEN = 56;

/** On-screen distance (px) inside the board border that still counts as hovering the edge. */
const INNER_BAND_SCREEN = 16;

/** On-screen half-length (px) of the hover zone along the edge, centred on the edge midpoint. */
const MID_ZONE_HALF_SCREEN = 60;

type EdgeResult = ArtworkLayoutDirection | null;

type BoardHover = { edge: EdgeResult; isInside: boolean };

const NO_HOVER: BoardHover = { edge: null, isInside: false };

type BoardEntry = {
  calculate: (x: number, y: number) => BoardHover;
  setResult: (hover: BoardHover) => void;
  isDragging: () => boolean;
};

// ── Global listener ──────────────────────────────────────────────
// A single window-level pointermove listener dispatches to all registered
// boards via a Map. Each board runs its own edge calc inside a shared rAF
// tick, so getBoundingClientRect is only called once per board per frame
// instead of once per listener per pointermove event.

const boardMap = new Map<string, BoardEntry>();
let globalRafId: number | null = null;
let globalLastX = -Infinity;
let globalLastY = -Infinity;
let globalListenerInstalled = false;

function flushBoardEdges() {
  globalRafId = null;
  for (const entry of boardMap.values()) {
    if (entry.isDragging()) {
      entry.setResult(NO_HOVER);
      continue;
    }
    entry.setResult(entry.calculate(globalLastX, globalLastY));
  }
}

function ensureGlobalListener() {
  if (globalListenerInstalled) return;
  globalListenerInstalled = true;

  const handlePointerMove = (e: PointerEvent) => {
    if (e.clientX === globalLastX && e.clientY === globalLastY) return;
    globalLastX = e.clientX;
    globalLastY = e.clientY;
    if (globalRafId !== null) return;
    globalRafId = requestAnimationFrame(flushBoardEdges);
  };

  const handlePointerLeave = () => {
    if (globalRafId !== null) {
      cancelAnimationFrame(globalRafId);
      globalRafId = null;
    }
    for (const entry of boardMap.values()) {
      entry.setResult(NO_HOVER);
    }
  };

  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerleave', handlePointerLeave);
  window.addEventListener('pointercancel', handlePointerLeave);
}

type UseArtworkBoardEdgesArgs = {
  board: ArtworkLayoutItem;
  zoom: number;
  containerRef: React.RefObject<HTMLElement | null>;
  isLayerDragging: boolean;
};

let edgeSeq = 0;

/**
 * Tracks which edge of a board the pointer is hovering near using a single
 * global pointermove listener shared across all board instances.
 */
export function useArtworkBoardEdges({
  board,
  zoom,
  containerRef,
  isLayerDragging,
}: UseArtworkBoardEdgesArgs) {
  const [hoverEdge, setHoverEdge] = useState<EdgeResult>(null);
  const [isBoardHovered, setIsBoardHovered] = useState(false);
  const isDraggingRef = useRef(isLayerDragging);
  isDraggingRef.current = isLayerDragging;
  const entryIdRef = useRef<string>('');

  const calculateHoverEdge = useCallback(
    (mouseX: number, mouseY: number): BoardHover => {
      if (isDraggingRef.current || !containerRef.current) return NO_HOVER;

      const rect = containerRef.current.getBoundingClientRect();
      // The board container only pads 64px *canvas* per side, which at low zoom
      // is shorter than the knot's constant on-screen offset. Pad the early-out
      // guard by a fixed on-screen band so hovering the knot never falls outside.
      const guardPad = EDGE_BAND_SCREEN;
      if (
        mouseX < rect.left - guardPad ||
        mouseX > rect.right + guardPad ||
        mouseY < rect.top - guardPad ||
        mouseY > rect.bottom + guardPad
      )
        return NO_HOVER;

      const x = (mouseX - rect.left) / zoom - 64;
      const y = (mouseY - rect.top) / zoom - 64;

      const safeZoom = zoom > 0 ? zoom : 1;
      // Convert screen-space band widths to canvas units so the hover zone
      // stays a constant on-screen size (and always reaches the Dolly-Zoomed
      // edge button) regardless of zoom.
      const edgeBand = EDGE_BAND_SCREEN / safeZoom;
      const innerBand = INNER_BAND_SCREEN / safeZoom;

      const midZone = MID_ZONE_HALF_SCREEN / safeZoom;

      const withinX = Math.abs(x - board.width / 2) <= midZone;
      const withinY = Math.abs(y - board.height / 2) <= midZone;

      const isInside = x >= 0 && x <= board.width && y >= 0 && y <= board.height;

      let edge: EdgeResult = null;
      if (withinX && y >= -edgeBand && y < innerBand) edge = 'top';
      else if (withinY && x >= board.width - innerBand && x <= board.width + edgeBand)
        edge = 'right';
      else if (withinX && y > board.height - innerBand && y <= board.height + edgeBand)
        edge = 'bottom';
      else if (withinY && x >= -edgeBand && x < innerBand) edge = 'left';

      return { edge, isInside };
    },
    [board.width, board.height, zoom, containerRef],
  );

  useEffect(() => {
    ensureGlobalListener();
    const id = `edge-${++edgeSeq}`;
    entryIdRef.current = id;

    boardMap.set(id, {
      calculate: calculateHoverEdge,
      setResult: (hover) => {
        setHoverEdge(hover.edge);
        setIsBoardHovered(hover.isInside);
      },
      isDragging: () => isDraggingRef.current,
    });

    return () => {
      boardMap.delete(id);
    };
  }, [calculateHoverEdge]);

  // Clear hover edge when drag starts.
  useEffect(() => {
    if (!isLayerDragging) return;
    setHoverEdge(null);
    setIsBoardHovered(false);
  }, [isLayerDragging]);

  return { hoverEdge, isBoardHovered, setHoverEdge };
}
