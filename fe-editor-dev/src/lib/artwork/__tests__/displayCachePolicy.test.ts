import { describe, expect, it } from 'vitest';
import {
  DISPLAY_CACHE_MAX_PIXEL_RATIO,
  DISPLAY_CACHE_MIN_PIXEL_RATIO,
  TEXT_LIVE_CACHE_PIXEL_RATIO,
  canBakeCacheRect,
  computeDisplayCachePixelRatio,
  displayCacheBucket,
  shouldCacheLayerContent,
} from '@/lib/artwork/displayCachePolicy';

describe('computeDisplayCachePixelRatio', () => {
  it('tracks zoom × stage pixelRatio (cap 1.5) within [0.25, 2]', () => {
    expect(computeDisplayCachePixelRatio(0.4, 1)).toBeCloseTo(0.4);
    expect(computeDisplayCachePixelRatio(0.2, 2)).toBeCloseTo(0.3); // 0.2 × 1.5
    expect(computeDisplayCachePixelRatio(1, 2)).toBeCloseTo(1.5);
    expect(computeDisplayCachePixelRatio(1, 1)).toBeCloseTo(1);
    expect(computeDisplayCachePixelRatio(2, 2)).toBeCloseTo(DISPLAY_CACHE_MAX_PIXEL_RATIO);
  });

  it('clamps to the floor at extreme zoom-out', () => {
    expect(computeDisplayCachePixelRatio(0.01, 1)).toBeCloseTo(DISPLAY_CACHE_MIN_PIXEL_RATIO);
    expect(computeDisplayCachePixelRatio(0.05, 2)).toBeCloseTo(DISPLAY_CACHE_MIN_PIXEL_RATIO); // 0.075 → floor
  });

  it('treats missing zoom as 1× and missing dpr as 1', () => {
    expect(computeDisplayCachePixelRatio(undefined, 2)).toBeCloseTo(1.5);
    expect(computeDisplayCachePixelRatio(1, 0)).toBeCloseTo(1);
  });
});

describe('displayCacheBucket', () => {
  it('quantizes the ratio into stable 0.25 steps', () => {
    expect(displayCacheBucket(0.2, 2)).toBe(1); // 0.3 / 0.25 → 1
    expect(displayCacheBucket(1, 2)).toBe(6); // 1.5 / 0.25 → 6
    expect(displayCacheBucket(2, 2)).toBe(8); // 2 / 0.25 → 8
    expect(displayCacheBucket(0.5, 2)).toBe(3); // 0.75 / 0.25 → 3
  });
});

describe('canBakeCacheRect', () => {
  it('rejects zero rects and sub-1-device-px bakes (would round the canvas to 0)', () => {
    expect(canBakeCacheRect(0, 10, 1)).toBe(false);
    expect(canBakeCacheRect(10, 0, 1)).toBe(false);
    expect(canBakeCacheRect(2, 50, 0.25)).toBe(false); // 0.5 device px → canvas rounds to 0
    expect(canBakeCacheRect(3.9, 50, 0.25)).toBe(false); // 0.975 device px < 1
    expect(canBakeCacheRect(50, 0.5, 0.25)).toBe(false); // 0.125 device px
  });

  it('accepts rects with at least 1 device px on both axes (raw product, no ceil)', () => {
    expect(canBakeCacheRect(4, 50, 0.25)).toBe(true); // exactly 1.0 device px
    expect(canBakeCacheRect(2, 2, 0.5)).toBe(true);
    expect(canBakeCacheRect(1, 1, 2)).toBe(true);
    expect(canBakeCacheRect(300, 45, 1.5)).toBe(true);
  });
});

describe('shouldCacheLayerContent', () => {
  const base = { isSelected: false, cachePixelRatio: 1 };

  it('caches passive text/vector/starmap/crossword content', () => {
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT' })).toBe(true);
    expect(shouldCacheLayerContent({ ...base, layerType: 'VECTOR' })).toBe(true);
    expect(shouldCacheLayerContent({ ...base, layerType: 'STARMAP' })).toBe(true);
    expect(shouldCacheLayerContent({ ...base, layerType: 'CROSSWORD' })).toBe(true);
    expect(shouldCacheLayerContent({ ...base })).toBe(true);
  });

  it('never caches raster content (Word Cloud, QR code, Word Search, runtime plugins)', () => {
    // Already a display bitmap: a cache resampled it again and it looked soft when unselected.
    for (const layerType of ['WORD_CLOUD', 'QRCODE', 'WORD_SEARCH', undefined]) {
      expect(shouldCacheLayerContent({ ...base, layerType, rasterContent: true })).toBe(false);
    }
    // The flag decides, not the layer type.
    expect(shouldCacheLayerContent({ ...base, layerType: 'WORD_CLOUD' })).toBe(true);
  });

  it('never caches selected or multi-selected layers', () => {
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT', isSelected: true })).toBe(false);
    expect(shouldCacheLayerContent({ ...base, layerType: 'VECTOR', isMultiSelected: true })).toBe(
      false,
    );
  });

  it('excludes IMAGE and OBJECT layers', () => {
    expect(shouldCacheLayerContent({ ...base, layerType: 'IMAGE' })).toBe(false);
    expect(shouldCacheLayerContent({ ...base, layerType: 'OBJECT' })).toBe(false);
  });

  it('excludes mesh-warp text (imperative fast-path content)', () => {
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT', warpType: 'distort' })).toBe(
      false,
    );
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT', warpType: 'wave' })).toBe(false);
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT', warpType: 'wrap' })).toBe(false);
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT', warpType: 'circle' })).toBe(false);
    expect(shouldCacheLayerContent({ ...base, layerType: 'TEXT', warpType: 'none' })).toBe(true);
  });

  it('renders text live above the crispness threshold', () => {
    expect(
      shouldCacheLayerContent({
        ...base,
        layerType: 'TEXT',
        cachePixelRatio: TEXT_LIVE_CACHE_PIXEL_RATIO,
      }),
    ).toBe(true);
    expect(
      shouldCacheLayerContent({
        ...base,
        layerType: 'TEXT',
        cachePixelRatio: TEXT_LIVE_CACHE_PIXEL_RATIO + 0.01,
      }),
    ).toBe(false);
  });

  it('keeps non-text layers cached at any ratio within the cap', () => {
    expect(
      shouldCacheLayerContent({
        ...base,
        layerType: 'STARMAP',
        cachePixelRatio: DISPLAY_CACHE_MAX_PIXEL_RATIO,
      }),
    ).toBe(true);
  });
});
