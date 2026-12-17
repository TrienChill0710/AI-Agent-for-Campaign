'use client';

import { useSyncExternalStore } from 'react';
import type { WcCustomShape } from '@makeit-pod/core/artwork/layers/wordcloud/engine/custom-shape';

/**
 * Shapes uploaded in this editor session, newest first ("Uploaded patterns"). Each layer keeps
 * its own outline in its config, so this list is only a shortcut to reuse an upload on another
 * layer; it is not saved.
 */
const MAX_SHAPES = 30;
let shapes: WcCustomShape[] = [];
const listeners = new Set<() => void>();

export function addUploadedShape(shape: WcCustomShape): void {
  shapes = [shape, ...shapes.filter((s) => s.path !== shape.path)].slice(0, MAX_SHAPES);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const snapshot = () => shapes;

export function useUploadedShapes(): WcCustomShape[] {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Test helper: forget every upload. */
export function clearUploadedShapes(): void {
  shapes = [];
  for (const listener of listeners) listener();
}
