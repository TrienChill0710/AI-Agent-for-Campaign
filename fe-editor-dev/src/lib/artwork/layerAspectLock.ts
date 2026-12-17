'use client';

const locks = new Map<string, number>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribeLayerAspectLocks(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Ratio (width/height) captured at lock time, or null when unlocked. */
export function getLayerAspectLock(layerId: string): number | null {
  return locks.get(layerId) ?? null;
}

export function hasLayerAspectLock(layerId: string): boolean {
  return locks.has(layerId);
}

/** Lock with the given ratio, or unlock when `null` (or a non-positive/invalid ratio). */
export function setLayerAspectLock(layerId: string, ratio: number | null): void {
  if (ratio === null || !Number.isFinite(ratio) || ratio <= 0) {
    if (locks.delete(layerId)) emit();
    return;
  }
  if (locks.get(layerId) === ratio) return;
  locks.set(layerId, ratio);
  emit();
}

/** Forget every lock — called on document load so locks never leak across artworks. */
export function clearLayerAspectLocks(): void {
  if (locks.size === 0) return;
  locks.clear();
  emit();
}

export function remapLayerAspectLocks(resolve: (layerId: string) => string | null): void {
  if (locks.size === 0) return;
  const entries = [...locks];
  locks.clear();
  let changed = false;
  for (const [layerId, ratio] of entries) {
    const nextId = resolve(layerId);
    if (nextId !== layerId) changed = true;
    if (nextId !== null) locks.set(nextId, ratio);
  }
  if (changed) emit();
}
