'use client';

import { useCallback, useEffect } from 'react';
import debounce from 'lodash/debounce';
import { toast as sonnerToast } from 'sonner';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { artworkTextWarps, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { axisAlignedBounds } from '@makeit-pod/core/shared/geometry/bounds';
import { getArtworkLayerVisualBounds } from '@makeit-pod/core/artwork/queries/selectionBounds';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import {
  computeWorldViewportRect,
  isWorldRectFullyOutside,
  resolveFitCameraForRect,
  unionWorldRects,
  type ViewportSize,
  type WorldRect,
} from '@/lib/artwork/layerOutOfView';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';

const TOAST_ID = 'artwork-layer-out-of-view';
const TOAST_DURATION_MS = 60 * 60 * 1000;
const CAMERA_DEBOUNCE_MS = 300;

export type ContentRef = { kind: 'layout' | 'layer'; id: string };

type ResolvedLayer = { layer: SelectableArtworkLayer; offset: Point };

/**
 * Finds a layer by id (searching inside object groups) and its world offset:
 * the layout origin plus every containing object's origin.
 */
function findLayerWithOffset(
  layers: readonly SelectableArtworkLayer[],
  layerId: string,
  offset: Point,
): ResolvedLayer | null {
  for (const layer of layers) {
    if (String(layer.id) === layerId) return { layer, offset };
    if (isArtworkObjectLayer(layer)) {
      const nested = findLayerWithOffset(layer.layers, layerId, {
        x: offset.x + layer.xCoordinate,
        y: offset.y + layer.yCoordinate,
      });
      if (nested) return nested;
    }
  }
  return null;
}

function getLayerWorldAabb(layer: SelectableArtworkLayer, offset: Point): WorldRect {
  return axisAlignedBounds(
    getArtworkLayerVisualBounds(artworkTextWarps, editorTextMeasurements, layer, offset),
  );
}

/** Every visible content item: boards of visible layouts plus their layers. */
function collectVisibleContentRefs(): ContentRef[] {
  const { layoutItems } = useArtworkEditorStore.getState();
  const refs: ContentRef[] = [];
  for (const layout of layoutItems) {
    if (layout.hidden) continue;
    // The virtual canvas has no rect — only its free-floating layers count.
    if (!layout.isCanvas) {
      refs.push({ kind: 'layout', id: String(layout.id) });
    }
    for (const layer of layout.layers ?? []) {
      if (!isSelectableArtworkLayer(layer)) continue;
      refs.push({ kind: 'layer', id: String(layer.id) });
    }
  }
  return refs;
}

/**
 * Resolves the given content refs in world space and reports:
 * - `found`: whether any ref resolved to a real board/layer (unresolvable
 *   refs, e.g. deleted layers, are ignored);
 * - `anyInView`: whether any resolved item is (partially) visible;
 * - `outOfViewAabbs`: world AABBs of everything that is fully outside the
 *   viewport.
 */
function inspectContentVisibility(
  refs: readonly ContentRef[],
  viewportRect: WorldRect,
): { found: boolean; anyInView: boolean; outOfViewAabbs: WorldRect[] } {
  const { layoutItems } = useArtworkEditorStore.getState();
  const outOfViewAabbs: WorldRect[] = [];
  let found = false;
  let anyInView = false;

  for (const layout of layoutItems) {
    const layoutId = String(layout.id);
    const layoutAabb = {
      x: layout.xCoordinate,
      y: layout.yCoordinate,
      width: layout.width,
      height: layout.height,
    };
    const hasLayoutRef = refs.some((r) => r.kind === 'layout' && r.id === layoutId);
    if (hasLayoutRef && !layout.isCanvas) {
      found = true;
      if (isWorldRectFullyOutside(layoutAabb, viewportRect)) {
        // A fully outside board drags its layers with it — one AABB is enough.
        outOfViewAabbs.push(layoutAabb);
        continue;
      }
      anyInView = true;
    }

    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    for (const ref of refs) {
      if (ref.kind !== 'layer') continue;
      const resolved = findLayerWithOffset(selectable, ref.id, {
        x: layout.xCoordinate,
        y: layout.yCoordinate,
      });
      if (!resolved) continue;
      found = true;
      const aabb = getLayerWorldAabb(resolved.layer, resolved.offset);
      if (isWorldRectFullyOutside(aabb, viewportRect)) {
        outOfViewAabbs.push(aabb);
      } else {
        anyInView = true;
      }
    }
  }
  return { found, anyInView, outOfViewAabbs };
}

/**
 * Imperative check — mirrors the mockup editor's `checkOutOfView`. Call it
 * after a drag commit and (debounced) after every camera change. Shows a toast
 * with a "Show" action only when none of the given boards/layers is visible
 * anymore (all of them fully outside the viewport), and dismisses it as soon
 * as any content is back in view.
 */
export function checkArtworkOutOfView(
  refs: readonly ContentRef[],
  viewportSize: ViewportSize,
): void {
  const store = useArtworkEditorStore.getState();
  const viewportRect = computeWorldViewportRect(store.camera, viewportSize);
  const { found, anyInView } = inspectContentVisibility(refs, viewportRect);

  if (!found || anyInView) {
    sonnerToast.dismiss(TOAST_ID);
    return;
  }

  sonnerToast(
    <>
      <strong>Your content</strong> is out of view
    </>,
    {
      id: TOAST_ID,
      duration: TOAST_DURATION_MS,
      action: {
        label: 'Show',
        onClick: () => focusContentIntoView(refs, viewportSize),
      },
    },
  );
}

/**
 * Action of the out-of-view toast: zoom the camera to fit the union of the
 * content that is still fully outside the viewport.
 */
export function focusContentIntoView(
  refs: readonly ContentRef[],
  viewportSize: ViewportSize,
): void {
  const store = useArtworkEditorStore.getState();
  const viewportRect = computeWorldViewportRect(store.camera, viewportSize);
  const union = unionWorldRects(inspectContentVisibility(refs, viewportRect).outOfViewAabbs);
  if (!union) {
    sonnerToast.dismiss(TOAST_ID);
    return;
  }

  store.setCamera(resolveFitCameraForRect(store.camera, viewportSize, union));
  sonnerToast.dismiss(TOAST_ID);
}

/**
 * Watches the camera: when panning/zooming leaves no board or layer visible
 * anymore, the out-of-view toast appears (debounced so it never fires
 * mid-pan). Returns the check function to also run after a drag commit — it
 * reports the same "no content visible" state regardless of which layer moved.
 */
export function useArtworkOutOfViewToast(viewportSize: ViewportSize) {
  const checkOutOfView = useCallback(
    () => checkArtworkOutOfView(collectVisibleContentRefs(), viewportSize),
    [viewportSize],
  );

  useEffect(() => {
    const debouncedCheck = debounce(checkOutOfView, CAMERA_DEBOUNCE_MS);

    const unsubscribe = useArtworkEditorStore.subscribe((s, p) => {
      if (s.camera !== p.camera) debouncedCheck();
    });

    return () => {
      unsubscribe();
      debouncedCheck.cancel();
    };
  }, [checkOutOfView]);

  return checkOutOfView;
}
