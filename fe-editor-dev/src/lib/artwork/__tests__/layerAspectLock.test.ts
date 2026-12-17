import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearLayerAspectLocks,
  getLayerAspectLock,
  hasLayerAspectLock,
  setLayerAspectLock,
} from '@/lib/artwork/layerAspectLock';

beforeEach(() => {
  clearLayerAspectLocks();
});

describe('layerAspectLock (UI-only module)', () => {
  it('starts unlocked', () => {
    expect(hasLayerAspectLock('layer-a')).toBe(false);
    expect(getLayerAspectLock('layer-a')).toBeNull();
  });

  it('locks a layer with its captured ratio', () => {
    setLayerAspectLock('layer-a', 500 / 300);
    expect(hasLayerAspectLock('layer-a')).toBe(true);
    expect(getLayerAspectLock('layer-a')).toBeCloseTo(500 / 300, 6);
  });

  it('re-locking the same layer overwrites the ratio', () => {
    setLayerAspectLock('layer-a', 2);
    setLayerAspectLock('layer-a', 3);
    expect(getLayerAspectLock('layer-a')).toBe(3);
  });

  it('keeps locks of different layers independent', () => {
    setLayerAspectLock('layer-a', 2);
    setLayerAspectLock('layer-b', 3);
    expect(getLayerAspectLock('layer-a')).toBe(2);
    expect(getLayerAspectLock('layer-b')).toBe(3);
  });

  it('unlocks by passing null', () => {
    setLayerAspectLock('layer-a', 2);
    setLayerAspectLock('layer-a', null);
    expect(hasLayerAspectLock('layer-a')).toBe(false);
    expect(getLayerAspectLock('layer-a')).toBeNull();
  });

  it('treats non-finite and non-positive ratios as unlock', () => {
    setLayerAspectLock('layer-a', Number.NaN);
    expect(hasLayerAspectLock('layer-a')).toBe(false);
    setLayerAspectLock('layer-b', 0);
    expect(hasLayerAspectLock('layer-b')).toBe(false);
  });

  it('clears every lock', () => {
    setLayerAspectLock('layer-a', 2);
    setLayerAspectLock('layer-b', 3);
    clearLayerAspectLocks();
    expect(hasLayerAspectLock('layer-a')).toBe(false);
    expect(hasLayerAspectLock('layer-b')).toBe(false);
  });
});
