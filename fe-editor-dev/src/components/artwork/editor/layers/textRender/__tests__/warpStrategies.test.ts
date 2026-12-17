import { beforeEach, describe, expect, it, vi } from 'vitest';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { warpStrategies, type WarpStrategyContext } from '../warpStrategies';

// Regression: the resize preview state (resizeGeometry / resizeActive /
// resizeFontSize) lives in module-level singletons, but sibling layers re-render
// on every store update during a drag (React.memo is beaten by fresh callback
// props). Without per-layer scoping every wave/distort/wrap layer would draw the
// dragged layer's resizeGeometry. Each strategy must gate its resize fast path
// and isResizing on `resizeLayerId === ctx.layer.id`.

// The wave fast-path fallback feeds transformGeometryToWave a fontSize: it must
// be the LAYOUT font — not font×heightScale, which the transform squares
// internally (amplitude ≈ F·hs²) producing a preview taller/more diagonal than
// the committed wave (the "gần vuông + chéo + nháy bounding" symptom).
const transformGeometryToWave = vi.hoisted(() => vi.fn());

vi.mock('@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveGeometryTransform', () => ({
  transformGeometryToWave,
}));

const geometry = { glyphs: [], lineRanges: [], paths: [], bounds: {}, metrics: {} } as never;

function ctxFor(layerId: string): WarpStrategyContext {
  return {
    layer: {
      id: layerId,
      warp: { type: 'wave' },
      font: { size: 20 },
      width: 100,
      layout: { letterSpacing: 0, align: 'left' },
    },
    baseGeometryRef: { current: { glyphs: [] } as never },
    baseLayoutCacheRef: { current: null },
    baseLayoutSig: '',
    textShapeRef: { current: null },
    runDragFastPath: () => true,
    lastDistortDragPaintRef: { current: 0 },
    lastWaveDragPaintRef: { current: 0 },
    lastWrapDragPaintRef: { current: 0 },
  } as unknown as WarpStrategyContext;
}

beforeEach(() => {
  distortDragState.resizeActive = false;
  distortDragState.resizeLayerId = null;
  distortDragState.resizeGeometry = null;
  distortDragState.active = false;
  distortDragState.activeLayerId = null;
  waveDragState.resizeFontSize = 0;
  waveDragState.resizeLayerId = null;
  waveDragState.resizeGeometry = null;
  waveDragState.active = false;
  waveDragState.activeLayerId = null;
  wrapDragState.resizeActive = false;
  wrapDragState.resizeLayerId = null;
  wrapDragState.resizeGeometry = null;
  wrapDragState.active = false;
  wrapDragState.activeLayerId = null;
  transformGeometryToWave.mockReset();
  transformGeometryToWave.mockReturnValue({
    geometry: {
      glyphs: [],
      lineRanges: [],
      paths: [],
      bounds: { x: 0, y: 0, width: 10, height: 10 },
      metrics: {},
    },
  });
});

describe('warp resize fast paths are scoped to the dragged layer', () => {
  it('distort: sibling layer ignores resizeGeometry during a resize', () => {
    distortDragState.resizeActive = true;
    distortDragState.resizeLayerId = 'layer-A';
    distortDragState.resizeGeometry = geometry;

    // The OWNING layer takes the direct-emit fast path with the preview geometry.
    expect(warpStrategies.distort.buildFastPath(ctxFor('layer-A'))).toEqual(
      expect.objectContaining({ mode: 'direct-emit', geometry }),
    );
    // A sibling that happens to re-render must fall through (null), NOT draw A's preview.
    expect(warpStrategies.distort.buildFastPath(ctxFor('layer-B'))).toBeNull();
    expect(warpStrategies.distort.isResizing(ctxFor('layer-A').layer as never)).toBe(true);
    expect(warpStrategies.distort.isResizing(ctxFor('layer-B').layer as never)).toBe(false);
  });

  it('wave: sibling layer ignores resizeGeometry during a resize', () => {
    waveDragState.resizeFontSize = 20;
    waveDragState.resizeLayerId = 'layer-A';
    waveDragState.resizeGeometry = geometry;

    expect(warpStrategies.wave.buildFastPath(ctxFor('layer-A'))).toEqual(
      expect.objectContaining({ mode: 'direct-emit', geometry }),
    );
    expect(warpStrategies.wave.buildFastPath(ctxFor('layer-B'))).toBeNull();
    expect(warpStrategies.wave.isResizing(ctxFor('layer-A').layer as never)).toBe(true);
    expect(warpStrategies.wave.isResizing(ctxFor('layer-B').layer as never)).toBe(false);
  });

  it('wrap: isResizing is scoped to the dragged layer', () => {
    wrapDragState.resizeActive = true;
    wrapDragState.resizeLayerId = 'layer-A';
    wrapDragState.resizeGeometry = geometry;

    expect(warpStrategies.wrap.isResizing(ctxFor('layer-A').layer as never)).toBe(true);
    expect(warpStrategies.wrap.isResizing(ctxFor('layer-B').layer as never)).toBe(false);
  });

  it('wrap: box-resize takes the direct-emit fast path and consumes resizeGeometry', () => {
    wrapDragState.resizeActive = true;
    wrapDragState.resizeLayerId = 'layer-A';
    wrapDragState.resizeGeometry = geometry;

    // The owning layer paints the pre-computed preview synchronously (so the text
    // follows the box during the drag instead of the async full render, which
    // every drag move cancels mid-await).
    const outcome = warpStrategies.wrap.buildFastPath(ctxFor('layer-A'));
    expect(outcome).toEqual(expect.objectContaining({ mode: 'direct-emit', geometry }));
    // The preview is consumed per paint — a second call must not re-emit it.
    expect(wrapDragState.resizeGeometry).toBeNull();

    // A sibling must NOT draw the owning layer's preview, and must not consume it.
    wrapDragState.resizeGeometry = geometry;
    expect(warpStrategies.wrap.buildFastPath(ctxFor('layer-B'))).toBeNull();
    expect(wrapDragState.resizeGeometry).toBe(geometry);
  });

  it('wave: fast-path fallback warps with the LAYOUT font, not font×heightScale', () => {
    // No pre-computed geometry → buildFastPath falls back to recomputing from the
    // layer's OWN cached base. The fontSize it passes to transformGeometryToWave
    // must be the layout font (20), NOT 20×heightScale — the transform layers
    // heightScale onto knots/band itself, so multiplying here squares it (the
    // preview gets taller/more diagonal than the committed wave and flickers).
    waveDragState.resizeFontSize = 20;
    waveDragState.resizeLayerId = 'layer-A';
    waveDragState.resizeGeometry = null;

    const outcome = warpStrategies.wave.buildFastPath(ctxFor('layer-A'));
    expect(outcome).toEqual(expect.objectContaining({ mode: 'direct-emit' }));
    const [, , , previewFontSize] = transformGeometryToWave.mock.calls[0];
    expect(previewFontSize).toBe(20);
  });
});
