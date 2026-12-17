'use client';

import type React from 'react';
import { useEffect, useRef } from 'react';
import { measureViewportPanelInsets } from '@/components/artwork/editor/canvas/ViewportBoundsContext';
import { resolveBuyerPreviewScale } from '@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement';
import {
  BUYER_PREVIEW_DYNAMIC_MAX_HEIGHT,
  BUYER_PREVIEW_FRAME_SELECTOR,
  PERSONALIZE_SWITCHER_GAP,
  PERSONALIZE_SWITCHER_HEIGHT,
  PERSONALIZE_SWITCHER_LABEL_HEIGHT,
} from '@/constants/artworkPersonalize.constants';
import { TOOLBAR_VIEWPORT_MARGIN } from '@/lib/artwork/toolbarClamp';
import type { ArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { animateCameraTo } from '@/lib/artwork/animateCamera';
import { toBoardRect, unionWorldRects, type WorldRect } from '@/lib/artwork/layerOutOfView';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore, type ArtworkEditorState } from '@/stores/artworkEditorStore';

const FOCUS_DURATION_MS = 400;
const FOCUS_PADDING = 24;
const SWITCHER_CLEARANCE =
  TOOLBAR_VIEWPORT_MARGIN.top +
  PERSONALIZE_SWITCHER_LABEL_HEIGHT +
  PERSONALIZE_SWITCHER_HEIGHT +
  PERSONALIZE_SWITCHER_GAP;

type FocusRegion = {
  viewport: { width: number; height: number };
  rightInset: number;
  leftInset?: number;
  topInset?: number;
};

function resolveCenteredCamera(
  zoom: number,
  { viewport, rightInset, leftInset = 0, topInset = 0 }: FocusRegion,
  bounds: WorldRect,
): ArtworkLayoutCamera {
  const regionWidth = Math.max(viewport.width - leftInset - rightInset, 1);
  const regionHeight = Math.max(viewport.height - topInset, 1);
  return {
    x: leftInset + regionWidth / 2 - (bounds.x + bounds.width / 2) * zoom,
    y: topInset + regionHeight / 2 - (bounds.y + bounds.height / 2) * zoom,
    zoom,
  };
}

export function resolvePersonalizeFocusCamera({
  camera,
  viewport,
  rightInset,
  leftInset = 0,
  topInset = 0,
  bounds,
}: FocusRegion & {
  camera: ArtworkLayoutCamera;
  bounds: WorldRect;
}): ArtworkLayoutCamera {
  const regionWidth = Math.max(viewport.width - leftInset - rightInset, 1);
  const fitZoom = Math.min(
    Math.max(regionWidth - FOCUS_PADDING * 2, 1) / Math.max(bounds.width, 1),
    Math.max(viewport.height - topInset - FOCUS_PADDING * 2, 1) / Math.max(bounds.height, 1),
  );
  return resolveCenteredCamera(
    Math.min(camera.zoom, fitZoom),
    { viewport, rightInset, leftInset, topInset },
    bounds,
  );
}

export function resolvePersonalizeExitCamera({
  camera,
  viewport,
  bounds,
}: {
  camera: ArtworkLayoutCamera;
  viewport: FocusRegion['viewport'];
  bounds: WorldRect;
}): ArtworkLayoutCamera {
  return resolveCenteredCamera(camera.zoom, { viewport, rightInset: 0 }, bounds);
}

function measureFocusRegion(viewport: HTMLElement): FocusRegion {
  const { width, height } = viewport.getBoundingClientRect();
  return { viewport: { width, height }, rightInset: measureViewportPanelInsets(viewport).right };
}

function resolveSharedLayerPickEnterCamera(
  store: ArtworkEditorState,
  viewport: HTMLElement,
  layoutId: string,
): ArtworkLayoutCamera | null {
  const board = store.layoutItems.find((item) => item.id === layoutId);
  if (!board) return null;
  const { width, height } = viewport.getBoundingClientRect();
  const insets = measureViewportPanelInsets(viewport);
  return resolvePersonalizeFocusCamera({
    camera: store.camera,
    viewport: { width, height },
    leftInset: insets.left,
    rightInset: insets.right,
    bounds: toBoardRect(board),
  });
}

function resolveEnterCamera(
  store: ArtworkEditorState,
  viewport: HTMLElement,
  mode: ArtworkPersonalizeMode,
): ArtworkLayoutCamera | null {
  const board = store.layoutItems.find((item) => item.id === mode.layoutId);
  const origin = store.buyerPreviewOrigin;
  const preview = viewport.querySelector<HTMLElement>(BUYER_PREVIEW_FRAME_SELECTOR);
  if (!board || !origin || !preview) return null;

  const scale = resolveBuyerPreviewScale(board);
  const isDynamic = mode.mediaKind === 'dynamic-image' || mode.mediaKind === 'dynamic-vector';
  const previewHeight = isDynamic
    ? Math.max(preview.offsetHeight, BUYER_PREVIEW_DYNAMIC_MAX_HEIGHT)
    : preview.offsetHeight;
  const bounds = unionWorldRects([
    toBoardRect(board),
    {
      x: origin.x,
      y: origin.y,
      width: preview.offsetWidth * scale,
      height: previewHeight * scale,
    },
  ]);
  if (!bounds) return null;
  const region = measureFocusRegion(viewport);
  const focused = resolvePersonalizeFocusCamera({ camera: store.camera, ...region, bounds });
  const boardTop = focused.y + board.yCoordinate * focused.zoom;
  if (boardTop >= SWITCHER_CLEARANCE) return focused;
  return resolvePersonalizeFocusCamera({
    camera: store.camera,
    ...region,
    topInset: SWITCHER_CLEARANCE - FOCUS_PADDING,
    bounds,
  });
}

function resolveExitCamera(
  store: ArtworkEditorState,
  viewport: HTMLElement,
  previousLayoutId: string,
): ArtworkLayoutCamera | null {
  const board =
    store.layoutItems.find((item) => item.id === store.activeLayoutId && !item.isCanvas) ??
    store.layoutItems.find((item) => item.id === previousLayoutId);
  if (!board) return null;
  const { width, height } = viewport.getBoundingClientRect();
  return resolvePersonalizeExitCamera({
    camera: store.camera,
    viewport: { width, height },
    bounds: toBoardRect(board),
  });
}

function animateCamera(store: ArtworkEditorState, to: ArtworkLayoutCamera): () => void {
  store.setIsCameraAnimating(true);
  const cancel = animateCameraTo(store.camera, to, FOCUS_DURATION_MS, store.setCamera, () =>
    store.setIsCameraAnimating(false),
  );
  return () => {
    cancel();
    store.setIsCameraAnimating(false);
  };
}

function useLayoutFocusCamera(
  layoutId: string | null,
  viewportRef: React.RefObject<HTMLElement | null>,
  resolveEnter: (store: ArtworkEditorState, viewport: HTMLElement) => ArtworkLayoutCamera | null,
): void {
  const resolveEnterRef = useRef(resolveEnter);
  resolveEnterRef.current = resolveEnter;
  const previousLayoutIdRef = useRef<string | null>(null);

  useEffect(() => {
    const previousLayoutId = previousLayoutIdRef.current;
    previousLayoutIdRef.current = layoutId;
    if ((layoutId === null) === (previousLayoutId === null)) return;

    const viewport = viewportRef.current;
    if (!viewport) return;
    const store = useArtworkEditorStore.getState();
    const to =
      layoutId === null
        ? previousLayoutId && resolveExitCamera(store, viewport, previousLayoutId)
        : resolveEnterRef.current(store, viewport);
    if (!to) return;
    return animateCamera(store, to);
  }, [layoutId, viewportRef]);
}

export function usePersonalizeCameraFocus(
  mode: ArtworkPersonalizeMode | null,
  viewportRef: React.RefObject<HTMLElement | null>,
): void {
  useLayoutFocusCamera(mode?.layoutId ?? null, viewportRef, (store, viewport) =>
    mode ? resolveEnterCamera(store, viewport, mode) : null,
  );
}

export function useSharedLayerPickCameraFocus(
  layoutId: string | null,
  viewportRef: React.RefObject<HTMLElement | null>,
): void {
  useLayoutFocusCamera(layoutId, viewportRef, (store, viewport) =>
    layoutId ? resolveSharedLayerPickEnterCamera(store, viewport, layoutId) : null,
  );
}
