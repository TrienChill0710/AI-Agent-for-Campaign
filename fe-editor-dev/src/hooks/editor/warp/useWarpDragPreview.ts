'use client';

import { useSyncExternalStore } from 'react';
import type { WarpAnchor, WarpPoint } from '@makeit-pod/core/mockup/model/mockup';

type WarpDragPreviewSnapshot = {
  warpMeshHandles: WarpPoint[] | null;
  warpAnchors: WarpAnchor[] | null;
};

let snapshot: WarpDragPreviewSnapshot = {
  warpMeshHandles: null,
  warpAnchors: null,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function getSnapshot() {
  return snapshot;
}

export function useWarpDragPreview() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot,
    getSnapshot,
  );
}

export function setWarpDragPreview(next: Partial<WarpDragPreviewSnapshot>) {
  snapshot = {
    ...snapshot,
    ...next,
  };
  emit();
}

export function clearWarpDragPreview() {
  if (snapshot.warpMeshHandles === null && snapshot.warpAnchors === null) return;

  snapshot = {
    warpMeshHandles: null,
    warpAnchors: null,
  };
  emit();
}
