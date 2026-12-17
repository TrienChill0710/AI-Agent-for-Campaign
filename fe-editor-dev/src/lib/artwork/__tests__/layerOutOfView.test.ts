import { describe, expect, it } from 'vitest';
import { ARTWORK_MAX_ZOOM, ARTWORK_MIN_ZOOM } from '@/constants/artworkEditor.constants';
import {
  FIT_PADDING,
  computeWorldViewportRect,
  isWorldRectFullyOutside,
  resolveFitCameraForRect,
  resolveFocusCameraForRect,
  unionWorldRects,
} from '@/lib/artwork/layerOutOfView';

describe('computeWorldViewportRect', () => {
  it('matches the viewport at zoom 1 with identity camera', () => {
    expect(computeWorldViewportRect({ x: 0, y: 0, zoom: 1 }, { width: 1200, height: 800 })).toEqual(
      {
        x: 0,
        y: 0,
        width: 1200,
        height: 800,
      },
    );
  });

  it('scales the world rect by 1/zoom', () => {
    const rect = computeWorldViewportRect(
      { x: 100, y: -50, zoom: 2 },
      { width: 1200, height: 800 },
    );
    expect(rect).toEqual({ x: -50, y: 25, width: 600, height: 400 });
  });

  it('falls back to zoom 1 on non-positive zoom', () => {
    expect(
      computeWorldViewportRect({ x: 0, y: 0, zoom: 0 }, { width: 1200, height: 800 }).width,
    ).toBe(1200);
  });
});

describe('isWorldRectFullyOutside', () => {
  const vp = { x: 0, y: 0, width: 500, height: 500 };

  it('returns false when rects overlap', () => {
    expect(isWorldRectFullyOutside({ x: 250, y: 250, width: 100, height: 100 }, vp)).toBe(false);
  });

  it('returns false when the rect touches the viewport edge', () => {
    expect(isWorldRectFullyOutside({ x: 500, y: 0, width: 100, height: 100 }, vp)).toBe(false);
  });

  it('returns true when fully outside on each side', () => {
    expect(isWorldRectFullyOutside({ x: 600, y: 0, width: 100, height: 100 }, vp)).toBe(true);
    expect(isWorldRectFullyOutside({ x: -200, y: 0, width: 100, height: 100 }, vp)).toBe(true);
    expect(isWorldRectFullyOutside({ x: 0, y: 600, width: 100, height: 100 }, vp)).toBe(true);
    expect(isWorldRectFullyOutside({ x: 0, y: -200, width: 100, height: 100 }, vp)).toBe(true);
  });
});

describe('unionWorldRects', () => {
  it('returns null for empty input', () => {
    expect(unionWorldRects([])).toBeNull();
  });

  it('merges disjoint rects into a covering box', () => {
    const union = unionWorldRects([
      { x: 0, y: 0, width: 100, height: 100 },
      { x: 200, y: 300, width: 50, height: 50 },
    ]);
    expect(union).toEqual({ x: 0, y: 0, width: 250, height: 350 });
  });
});

describe('resolveFocusCameraForRect', () => {
  it('keeps zoom and centers the rect in the viewport', () => {
    const camera = resolveFocusCameraForRect(
      { x: 0, y: 0, zoom: 2 },
      { width: 1200, height: 800 },
      { x: 10, y: 20, width: 80, height: 40 },
    );
    expect(camera).toEqual({ x: 500, y: 320, zoom: 2 });
  });

  it('falls back to zoom 1 on non-positive zoom', () => {
    const camera = resolveFocusCameraForRect(
      { x: 0, y: 0, zoom: 0 },
      { width: 1200, height: 800 },
      { x: 0, y: 0, width: 100, height: 100 },
    );
    expect(camera.zoom).toBe(1);
  });
});

describe('resolveFitCameraForRect', () => {
  const viewport = { width: 1200, height: 800 };

  it('zooms to fit the rect with padding, clamped to the editor range', () => {
    const camera = resolveFitCameraForRect({ x: 0, y: 0, zoom: 1 }, viewport, {
      x: 10,
      y: 20,
      width: 80,
      height: 40,
    });
    // 80×40 fits at min((1200-160)/80, (800-160)/40)=13 → clamped to max zoom.
    expect(camera.zoom).toBe(ARTWORK_MAX_ZOOM);
    expect(camera.x).toBe(viewport.width / 2 - 50 * camera.zoom);
    expect(camera.y).toBe(viewport.height / 2 - 40 * camera.zoom);
  });

  it('matches the fit formula for a rect smaller than the viewport', () => {
    const rect = { x: 0, y: 0, width: 500, height: 500 };
    const camera = resolveFitCameraForRect({ x: 0, y: 0, zoom: 1 }, viewport, rect);
    const availableW = Math.max(viewport.width - FIT_PADDING * 2, 1);
    const availableH = Math.max(viewport.height - FIT_PADDING * 2, 1);
    const expectedZoom = Math.max(
      ARTWORK_MIN_ZOOM,
      Math.min(ARTWORK_MAX_ZOOM, Math.min(availableW / rect.width, availableH / rect.height)),
    );
    expect(camera.zoom).toBe(expectedZoom);
    expect(camera.x).toBe(viewport.width / 2 - 250 * expectedZoom);
    expect(camera.y).toBe(viewport.height / 2 - 250 * expectedZoom);
  });

  it('falls back to a same-zoom re-center for a zero-area rect', () => {
    const camera = resolveFitCameraForRect({ x: 0, y: 0, zoom: 1.5 }, viewport, {
      x: 10,
      y: 20,
      width: 0,
      height: 50,
    });
    expect(camera).toEqual({ x: 585, y: 332.5, zoom: 1.5 });
  });
});
