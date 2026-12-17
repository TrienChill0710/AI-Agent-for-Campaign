'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { ARTWORK_MAX_ZOOM, ARTWORK_MIN_ZOOM } from '@/constants/artworkEditor.constants';

export type ArtworkLayoutPoint = { x: number; y: number };
export type ArtworkLayoutRect = { x: number; y: number; width: number; height: number };

type UseArtworkLayoutOptions = {
  minZoom?: number;
  maxZoom?: number;
  defaultCamera?: { x: number; y: number; zoom: number };
  initialRect?: ArtworkLayoutRect;
  fitPadding?: number;
  panOnBackgroundDrag?: boolean;
  boardSelector?: string;
};

const DEFAULT_CAMERA = { x: 0, y: 0, zoom: 1 } as const;
const DEFAULT_MIN_ZOOM = ARTWORK_MIN_ZOOM;
const DEFAULT_MAX_ZOOM = ARTWORK_MAX_ZOOM;
const DEFAULT_FIT_PADDING = 80;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function canScrollAncestor(target: Element, root: Element, deltaY: number): boolean {
  if (deltaY === 0) return false;
  for (let el: Element | null = target; el && el !== root; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const overflowY = getComputedStyle(el).overflowY;
    if (overflowY !== 'auto' && overflowY !== 'scroll') continue;
    const canMove =
      deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
    if (canMove) return true;
  }
  return false;
}

function isInsidePanel(target: EventTarget | null): target is Element {
  return target instanceof Element && Boolean(target.closest('[data-panel]'));
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

// Wheel deltas arrive in different units per device: trackpads send
// DOM_DELTA_PIXEL, mouse wheels DOM_DELTA_LINE (a notch ≈ 1 line), trackballs
// DOM_DELTA_PAGE. Normalize to CSS pixels.
function wheelDeltaUnit(event: WheelEvent, viewportHeight: number): number {
  switch (event.deltaMode) {
    case 1:
      return 16;
    case 2:
      return viewportHeight;
    default:
      return 1;
  }
}

export const WHEEL_ZOOM_SENSITIVITY_MOUSE = 0.004;
export const WHEEL_ZOOM_SENSITIVITY_PINCH = 0.014375;
export const WHEEL_ZOOM_MAX_DELTA = 100;
export const WHEEL_PINCH_MAX_DELTA = 40;
export const WHEEL_PAN_HORIZONTAL_GAIN = 1.15;
export const CANVAS_WHEEL_PASSTHROUGH_ATTRIBUTE = 'data-canvas-wheel';
export const SPACE_PAN_ATTRIBUTE = 'data-space-pan';

export function useArtworkLayout({
  minZoom = DEFAULT_MIN_ZOOM,
  maxZoom = DEFAULT_MAX_ZOOM,
  defaultCamera = DEFAULT_CAMERA,
  initialRect,
  fitPadding = DEFAULT_FIT_PADDING,
  panOnBackgroundDrag = true,
  boardSelector = '[data-board]',
}: UseArtworkLayoutOptions = {}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const lastPointerRef = useRef<ArtworkLayoutPoint | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  useEffect(() => {
    viewportRef.current?.toggleAttribute(SPACE_PAN_ATTRIBUTE, isSpacePressed);
  }, [isSpacePressed]);
  const physicalCtrlRef = useRef(false);
  const cameraRafRef = useRef<number | null>(null);
  const pendingPanRef = useRef<ArtworkLayoutPoint>({ x: 0, y: 0 });
  const pendingZoomRef = useRef<{ cursorX: number; cursorY: number; logScale: number } | null>(
    null,
  );

  // Camera + isPanning live in the store so only subscribers re-render on pan/zoom.
  // Consumers that need camera/isPanning should subscribe to the store directly.
  const setCamera = useArtworkEditorStore((s) => s.setCamera);
  const setIsPanning = useArtworkEditorStore((s) => s.setIsPanning);
  const fitShortcutRectRef = useRef<ArtworkLayoutRect | null>(null);
  const didInitRef = useRef(false);

  // Sync store camera to defaultCamera on first mount so a custom default is honoured.
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    setCamera(defaultCamera);
  }, [defaultCamera, setCamera]);

  const fitRect = useCallback(
    (rect: ArtworkLayoutRect) => {
      const viewport = viewportRef.current;
      if (!viewport || rect.width <= 0 || rect.height <= 0) return;

      const bounds = viewport.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const availableWidth = Math.max(bounds.width - fitPadding * 2, 1);
      const availableHeight = Math.max(bounds.height - fitPadding * 2, 1);
      const nextZoom = clamp(
        Math.min(availableWidth / rect.width, availableHeight / rect.height),
        minZoom,
        maxZoom,
      );
      const rectCenterX = rect.x + rect.width / 2;
      const rectCenterY = rect.y + rect.height / 2;

      setCamera({
        x: bounds.width / 2 - rectCenterX * nextZoom,
        y: bounds.height / 2 - rectCenterY * nextZoom,
        zoom: nextZoom,
      });
    },
    [fitPadding, maxZoom, minZoom, setCamera],
  );

  useEffect(() => {
    if (!initialRect) return;

    fitShortcutRectRef.current = initialRect;
    requestAnimationFrame(() => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const { width, height } = viewport.getBoundingClientRect();
      setCamera({
        x: width / 2 - (initialRect.x + initialRect.width / 2) * defaultCamera.zoom,
        y: height / 2 - (initialRect.y + initialRect.height / 2) * defaultCamera.zoom,
        zoom: defaultCamera.zoom,
      });
    });
  }, [defaultCamera.zoom, initialRect, setCamera]);

  // rAF-batched flush — shared by pointer-pan, wheel-pan and wheel-zoom so
  // multiple input events in a single frame coalesce into one setCamera call.
  const flushPendingCamera = useCallback(() => {
    cameraRafRef.current = null;
    const delta = pendingPanRef.current;
    const zoom = pendingZoomRef.current;
    if (delta.x === 0 && delta.y === 0 && zoom === null) return;
    pendingPanRef.current = { x: 0, y: 0 };
    pendingZoomRef.current = null;
    setCamera((prev) => {
      let next = prev;
      if (zoom) {
        const worldX = (zoom.cursorX - prev.x) / prev.zoom;
        const worldY = (zoom.cursorY - prev.y) / prev.zoom;
        const nextZoom = clamp(prev.zoom * Math.exp(zoom.logScale), minZoom, maxZoom);
        next = {
          x: zoom.cursorX - worldX * nextZoom,
          y: zoom.cursorY - worldY * nextZoom,
          zoom: nextZoom,
        };
      }
      if (delta.x === 0 && delta.y === 0) return next;
      return { ...next, x: next.x + delta.x, y: next.y + delta.y };
    });
  }, [maxZoom, minZoom, setCamera]);

  useEffect(() => {
    // Cmd+0/+/- zoom shortcuts live in useArtworkKeyboardShortcuts (via the
    // toolbar callbacks); hooking them here too would double-fire per press.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !isTypingTarget(event.target)) {
        event.preventDefault();
        setIsSpacePressed(true);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setIsSpacePressed(false);
      }
    };

    const trackPhysicalCtrl = (event: KeyboardEvent) => {
      physicalCtrlRef.current = event.ctrlKey;
    };

    const onBlur = () => {
      setIsSpacePressed(false);
      setIsPanning(false);
      physicalCtrlRef.current = false;
      lastPointerRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('keydown', trackPhysicalCtrl, true);
    window.addEventListener('keyup', trackPhysicalCtrl, true);
    window.addEventListener('blur', onBlur);
    return () => {
      if (cameraRafRef.current !== null) {
        cancelAnimationFrame(cameraRafRef.current);
        cameraRafRef.current = null;
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('keydown', trackPhysicalCtrl, true);
      window.removeEventListener('keyup', trackPhysicalCtrl, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [setIsPanning]);

  useEffect(() => {
    const blockBrowserZoom = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) event.preventDefault();
    };
    const blockGesture = (event: Event) => event.preventDefault();
    document.addEventListener('wheel', blockBrowserZoom, { passive: false, capture: true });
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    return () => {
      document.removeEventListener('wheel', blockBrowserZoom, { capture: true });
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
    };
  }, []);

  // Native non-passive wheel listener so preventDefault() actually blocks
  // browser-level gestures (macOS two-finger swipe = history back/forward,
  // Windows horizontal scroll bouncing, etc.). React's synthetic onWheel is
  // attached as passive at the root and cannot cancel these.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (event: WheelEvent) => {
      const target = event.target;
      // macOS trackpad pinch is reported as wheel + ctrlKey (synthesized by
      // the OS even when Ctrl isn't physically held). metaKey is real Cmd+wheel.
      const isZoomGesture = event.ctrlKey || event.metaKey;
      if (isInsidePanel(target)) {
        const passthrough = target.closest(`[${CANVAS_WHEEL_PASSTHROUGH_ATTRIBUTE}]`);
        if (!passthrough) return;
        if (!isZoomGesture && canScrollAncestor(target, passthrough, event.deltaY)) return;
      }

      event.preventDefault();

      const rect = viewport.getBoundingClientRect();
      const unit = wheelDeltaUnit(event, rect.height);

      if (isZoomGesture) {
        const isPinch =
          event.ctrlKey &&
          !event.metaKey &&
          !physicalCtrlRef.current &&
          event.deltaMode === 0 &&
          Math.abs(event.deltaY) < WHEEL_PINCH_MAX_DELTA;
        const delta = clamp(event.deltaY * unit, -WHEEL_ZOOM_MAX_DELTA, WHEEL_ZOOM_MAX_DELTA);
        const sensitivity = isPinch ? WHEEL_ZOOM_SENSITIVITY_PINCH : WHEEL_ZOOM_SENSITIVITY_MOUSE;
        pendingZoomRef.current = {
          cursorX: event.clientX - rect.left,
          cursorY: event.clientY - rect.top,
          logScale: (pendingZoomRef.current?.logScale ?? 0) - delta * sensitivity,
        };
        if (cameraRafRef.current === null) {
          cameraRafRef.current = requestAnimationFrame(flushPendingCamera);
        }
        return;
      }

      const shiftPan = event.shiftKey && !event.deltaX;
      const dx = shiftPan
        ? event.deltaY * unit
        : event.deltaX * unit * (event.deltaMode === 0 ? WHEEL_PAN_HORIZONTAL_GAIN : 1);
      const dy = shiftPan ? 0 : event.deltaY * unit;
      pendingPanRef.current = {
        x: pendingPanRef.current.x - dx,
        y: pendingPanRef.current.y - dy,
      };
      if (cameraRafRef.current === null) {
        cameraRafRef.current = requestAnimationFrame(flushPendingCamera);
      }
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [flushPendingCamera]);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const target = event.target;
      const isColorPicker =
        target instanceof Element && Boolean(target.closest('[data-color-picker-modal]'));
      if (isColorPicker) return;
      const panGesture = isSpacePressed || event.button === 1 || panOnBackgroundDrag;
      if (isInsidePanel(target)) {
        const passthrough = target.closest(`[${CANVAS_WHEEL_PASSTHROUGH_ATTRIBUTE}]`);
        if (!passthrough || !panGesture) return;
      }

      const isBoard = target instanceof Element && Boolean(target.closest(boardSelector));
      const canPan = isSpacePressed || event.button === 1 || (panOnBackgroundDrag && !isBoard);
      if (!canPan) return;

      // Mark the gesture as handled so downstream handlers (marquee selection)
      // bail on defaultPrevented instead of starting a selection drag too.
      event.preventDefault();

      setIsPanning(true);
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [boardSelector, isSpacePressed, panOnBackgroundDrag, setIsPanning],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!lastPointerRef.current) return;
      const dx = event.clientX - lastPointerRef.current.x;
      const dy = event.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      pendingPanRef.current = { x: pendingPanRef.current.x + dx, y: pendingPanRef.current.y + dy };
      if (cameraRafRef.current === null) {
        cameraRafRef.current = requestAnimationFrame(flushPendingCamera);
      }
    },
    [flushPendingCamera],
  );

  const stopPanning = useCallback(() => {
    if (cameraRafRef.current !== null) {
      cancelAnimationFrame(cameraRafRef.current);
      cameraRafRef.current = null;
    }
    flushPendingCamera();
    setIsPanning(false);
    lastPointerRef.current = null;
  }, [flushPendingCamera, setIsPanning]);

  return {
    viewportRef,
    isSpacePressed,
    setCamera,
    fitRect,
    eventHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: stopPanning,
      onPointerCancel: stopPanning,
    },
  };
}
