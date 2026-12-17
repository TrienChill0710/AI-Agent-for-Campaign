import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The resize previews its edit on the layer (the store takes it on resize end).
const setTextDragPreview = vi.fn();
vi.mock('@/lib/artwork/warpText/textDragPreview', () => ({ setTextDragPreview }));

// Envelope helpers are pure geometry; stub them with identifiable returns so the
// test asserts orchestration (which helper feeds which previewed edit) not their math.
const transformGeometryToWave = vi.hoisted(() => vi.fn());
// Identifiable fit return (7) so tests can prove the wrap resize derives
// heightScale from the new box (§8B) instead of multiplying the old value.
const fitWrapHeightScale = vi.hoisted(() => vi.fn(() => 7));

vi.mock('@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveGeometryTransform', () => ({
  transformGeometryToWave,
}));

vi.mock('@makeit-pod/core/artwork/layers/text/warp/engine/geometryUtils', () => ({
  scaleTextGeometry: (geo: unknown, _s: number) => geo,
}));

vi.mock('@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath', () => ({
  fitWrapHeightScale,
  resolveWrapExtras: () => [],
  resolveWrapKnots: () => ({ preset: 'custom' }),
  scaleWrapKnotsAmplitude: (k: unknown) => k,
  scaleWrapPayloadByRatio: (payload: unknown) => ({ ...(payload as object), scaled: true }),
}));

vi.mock(
  '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath')
    >()),
    clampHeightScale: (h: number) => h,
    // Derived heightScale: a non-1 value so tests can prove the preview warps with
    // the LAYOUT font (fontSize arg), not font×heightScale (double-count bug).
    fitWaveHeightScale: () => 2,
    scaleWavePayloadByRatio: (payload: unknown) => ({ ...(payload as object), scaled: true }),
  }),
);

vi.mock(
  '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope')
    >()),
    getDistortPointsLeft: () => 0,
    getDistortPointsRight: () => 100,
    getDistortPointsTop: () => 0,
    getDistortPointsBottom: () => 50,
    scaleDistortPointsByRatio: (payload: unknown) => ({ ...(payload as object), scaled: true }),
  }),
);

vi.mock('@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapGeometryTransform', () => ({
  transformGeometryToWrap: () => ({
    geometry: {
      glyphs: [],
      lineRanges: [],
      paths: [],
      bounds: { x: 0, y: 0, width: 200, height: 100 },
      metrics: { ascent: 0, descent: 0, lineHeightPx: 0 },
    },
  }),
}));

import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';

const { useMeshResize } = await import('@/hooks/artwork/editor/warpText/useMeshResize');

function setup(opts: {
  isDistortWarp?: boolean;
  isWaveWarp?: boolean;
  isWrapWarp?: boolean;
  payload?: Record<string, unknown>;
  warpBounds?: { x: number; y: number };
  measuredSize?: { width: number; height: number };
  startPos?: { x: number; y: number };
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
}) {
  const warpType = opts.isDistortWarp
    ? 'distort'
    : opts.isWaveWarp
      ? 'wave'
      : opts.isWrapWarp
        ? 'wrap'
        : 'none';
  const layer = {
    id: 'layer-1',
    rotation: opts.rotation ?? 0,
    transform: { flipX: opts.flipX ?? false, flipY: opts.flipY ?? false },
    width: 400,
    height: 400,
    content: { text: 'Sample' },
    font: { size: 40, family: 'Arial', weight: 400 },
    layout: { letterSpacing: 0, align: 'left' as const },
    warp: { type: warpType, payload: opts.payload ?? { heightScale: 1 } },
  } as never;
  const setWarpBounds = vi.fn();
  const setMeasuredSize = vi.fn();
  const warpBoundsRef = { current: opts.warpBounds ?? { x: 0, y: 0 } };
  const measuredSizeRef = { current: opts.measuredSize ?? { width: 100, height: 50 } };
  const resizeStartPosRef = { current: opts.startPos ?? { x: 10, y: 20 } };

  const { result } = renderHook(() =>
    useMeshResize({
      layer,
      isDistortWarp: opts.isDistortWarp ?? false,
      isWaveWarp: opts.isWaveWarp ?? false,
      isWrapWarp: opts.isWrapWarp ?? false,
      warpBoundsRef,
      measuredSizeRef,
      resizeStartPosRef,
      setWarpBounds,
      setMeasuredSize,
    }),
  );
  return { result, setWarpBounds, setMeasuredSize };
}

beforeEach(() => {
  setTextDragPreview.mockReset();
  transformGeometryToWave.mockReset();
  fitWrapHeightScale.mockClear();
  transformGeometryToWave.mockReturnValue({
    geometry: {
      glyphs: [],
      lineRanges: [],
      paths: [],
      bounds: { x: 0, y: 0, width: 200, height: 100 },
      metrics: { ascent: 0, descent: 0, lineHeightPx: 0 },
    },
  });
  waveDragState.baseGeometryLayerId = null;
  waveDragState.baseGeometry = null;
  waveDragState.commitBase = null;
  wrapDragState.baseGeometryLayerId = null;
  wrapDragState.baseGeometry = null;
});

describe('useMeshResize', () => {
  it('returns false for non-mesh layers and touches nothing', () => {
    const { result } = setup({});
    const handled = result.current.resizeMesh(200, 100, 'bottom-right');
    expect(handled).toBe(false);
    expect(setTextDragPreview).not.toHaveBeenCalled();
  });

  it('does nothing without a start snapshot but still claims the move', () => {
    const { result } = setup({ isDistortWarp: true });
    // snapshotMeshStart not called → ref is null
    const handled = result.current.resizeMesh(200, 100, 'bottom-right');
    expect(handled).toBe(true);
    expect(setTextDragPreview).not.toHaveBeenCalled();
  });

  it('distort: scales the mesh, previews bounds + warp and pushes the frame size', () => {
    const { result, setWarpBounds, setMeasuredSize } = setup({
      isDistortWarp: true,
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    const handled = result.current.resizeMesh(200, 100, 'bottom-right');

    expect(handled).toBe(true);
    // One preview edit carrying bounds + warp + position.
    expect(setTextDragPreview).toHaveBeenCalledTimes(1);
    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        bounds: { width: 200, height: 100, rotation: 0 },
        warp: expect.objectContaining({ type: 'distort' }),
        position: expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }),
      }),
    );
    // scaleX=2, scaleY=2, corner top-left=(0,0), startBounds=(0,0) → bounds stays (0,0).
    expect(setWarpBounds).toHaveBeenCalledWith({ x: 0, y: 0 });
    expect(setMeasuredSize).toHaveBeenCalledWith({ width: 200, height: 100 });
  });

  it('wave: edge drag uses uniform scale like a text-effect object', () => {
    const { result, setWarpBounds, setMeasuredSize } = setup({
      isWaveWarp: true,
      payload: {
        heightScale: 1,
        customKnots: [
          { point: { x: 0, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
        ],
      },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 5, y: 10 },
    });
    result.current.snapshotMeshStart();
    // Height 50→100 (rawScaleY=2), width unchanged (rawScaleX=1) → uniform scale = 2.
    const handled = result.current.resizeMesh(100, 100, 'bottom');

    expect(handled).toBe(true);
    expect(setTextDragPreview).toHaveBeenCalledTimes(1);
    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        // Bounds scale from STORED (400×400 × 2), not measured (100×50 × 2):
        // the baseline rebuilds from stored, so storing measured×s would shrink
        // the span/font ratio per resize. Frame (eager measured) still follows
        // the drag size.
        bounds: { width: 800, height: 800, rotation: 0 },
        font: { size: 80 },
        warp: expect.objectContaining({
          type: 'wave',
          payload: expect.objectContaining({
            heightScale: 1,
            customKnots: [
              { point: { x: 0, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
            ],
          }),
        }),
      }),
    );
    // Anchor = 'bottom': the bottom-right corner is dragged, so the top-left
    // edge is pinned. warpBounds scale about the static (top-left) edge —
    // x stays 5 (left edge pinned), y stays 10 (top edge pinned). The layer
    // position shifts by fontSize*(1-scale)/2 to keep the top edge in board
    // coords despite the fontSize growth (mesh default-bounds offset = -fontSize/2).
    expect(setWarpBounds).toHaveBeenCalledWith({ x: 5, y: 10 });
    expect(setMeasuredSize).toHaveBeenCalledWith({ width: 200, height: 100 });
    // shiftY = startFontSize * (1 - scale) / 2 = 40 * (1 - 2) / 2 = -20.
    // shiftX = 0 (X frame position depends only on layer.x + warpBounds.x; the
    // pinned bounds already keep the left edge constant).
    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        position: { x: 10, y: 0 },
      }),
    );
  });

  it('wave: corner drag uses uniform scale', () => {
    const { result } = setup({
      isWaveWarp: true,
      payload: { heightScale: 1 },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    // Width 100→200 (scaleX=2), height 50→100 (scaleY=2) → uniform scale = 2.
    const handled = result.current.resizeMesh(200, 100, 'bottom-right');

    expect(handled).toBe(true);
    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        bounds: { width: 800, height: 800, rotation: 0 },
        font: { size: 80 },
      }),
    );
  });

  it('wave: consecutive resizes keep the stored span/font ratio', () => {
    const waveLayer = (width: number, height: number, fontSize: number) =>
      ({
        id: 'layer-1',
        rotation: 0,
        transform: { flipX: false, flipY: false },
        width,
        height,
        font: { size: fontSize },
        layout: { letterSpacing: 0, align: 'left' as const },
        warp: { type: 'wave', payload: { heightScale: 1 } },
      }) as never;
    const measuredSizeRef = { current: { width: 100, height: 50 } };
    const mk = (layer: never) =>
      renderHook(() =>
        useMeshResize({
          layer,
          isDistortWarp: false,
          isWaveWarp: true,
          isWrapWarp: false,
          warpBoundsRef: { current: { x: 0, y: 0 } },
          measuredSizeRef,
          resizeStartPosRef: { current: { x: 10, y: 20 } },
          setWarpBounds: () => {},
          setMeasuredSize: () => {},
        }),
      );

    // First drag: stored 400×400 → 800×800, font 40 → 80 (scale 2). span/font = 10.
    const first = mk(waveLayer(400, 400, 40));
    first.result.current.snapshotMeshStart();
    first.result.current.resizeMesh(200, 100, 'bottom-right');
    expect(setTextDragPreview).toHaveBeenLastCalledWith(
      'layer-1',
      expect.objectContaining({
        bounds: { width: 800, height: 800, rotation: 0 },
        font: { size: 80 },
      }),
    );

    // Commit advances the measured ink box too (100×50 → 200×100).
    measuredSizeRef.current = { width: 200, height: 100 };

    // Second drag on the committed layer: stored 800×800 → 1200×1200, font 80 → 120
    // (scale 1.5). span/font stays 10 — the ratio must NOT shrink per resize.
    const second = mk(waveLayer(800, 800, 80));
    second.result.current.snapshotMeshStart();
    second.result.current.resizeMesh(300, 150, 'bottom-right');
    expect(setTextDragPreview).toHaveBeenLastCalledWith(
      'layer-1',
      expect.objectContaining({
        bounds: { width: 1200, height: 1200, rotation: 0 },
        font: { size: 120 },
      }),
    );
    // Ratio assertions (800/80 === 1200/120 === 10).
    expect(1200 / 120).toBe(800 / 80);
  });

  it('wave: drag preview warps against the post-resize stored span', () => {
    waveDragState.baseGeometry = {
      glyphs: [],
      lineRanges: [],
      paths: [],
      bounds: { x: 0, y: 0, width: 100, height: 50 },
      metrics: { ascent: 5, descent: 5, lineHeightPx: 20 },
    } as never;
    waveDragState.baseGeometryLayerId = 'layer-1';
    const { result } = setup({
      isWaveWarp: true,
      payload: { heightScale: 1 },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    result.current.resizeMesh(200, 100, 'bottom-right');

    // transformGeometryToWave(scaledBase, payload, envelopeWidth, fontSize, …) —
    // the preview envelope must be the POST-commit stored width (400×2), and the
    // fontSize must be the LAYOUT font (80 = font×scale). Feeding font×heightScale
    // would square hs (amplitude ≈ F·hs²) — the preview would look taller/more
    // diagonal and snap back at commit.
    const [, , envelopeWidth, previewFontSize] = transformGeometryToWave.mock.calls[0];
    expect(envelopeWidth).toBe(800);
    expect(previewFontSize).toBe(80);
  });

  // ── Wrap heightScale: §8B derivation, not per-drag accumulation ──
  // The envelope amplitude scales with the knots (width-driven) AND heightScale.
  // Multiplying the old hs by scale keeps stacking the scale on top of the knot
  // scaling (amplitude ≈ s²) until the 0.05–20 clamp saturates — the text then
  // stops growing while the box keeps growing. Built-in presets must derive hs
  // from the NEW box via fit (mirror wave), exactly like preset switch/Reset.
  it('wrap preset: derives heightScale from the new box via fit (§8B)', () => {
    const { result } = setup({
      isWrapWarp: true,
      payload: { heightScale: 1 },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    // Width 100→200, height 50→100 → uniform scale 2 → new box 200×100.
    result.current.resizeMesh(200, 100, 'bottom-right');

    expect(setTextDragPreview).toHaveBeenCalledTimes(1);
    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        bounds: { width: 200, height: 100, rotation: 0 },
        warp: expect.objectContaining({
          type: 'wrap',
          payload: expect.objectContaining({ heightScale: 7 }),
        }),
      }),
    );
    expect(fitWrapHeightScale).toHaveBeenCalledWith({ heightScale: 1 }, 200, 100, 40);
  });

  it('wrap custom knots: keeps heightScale untouched (free-form carve-out)', () => {
    const customKnots = [
      { point: { x: 0, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
    ];
    const { result } = setup({
      isWrapWarp: true,
      payload: { heightScale: 1, customKnots },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    result.current.resizeMesh(200, 100, 'bottom-right');

    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        warp: expect.objectContaining({
          payload: expect.objectContaining({ heightScale: 1 }),
        }),
      }),
    );
    expect(fitWrapHeightScale).not.toHaveBeenCalled();
  });

  it('wrap uploaded shape: keeps heightScale untouched (text stretches to fill)', () => {
    const { result } = setup({
      isWrapWarp: true,
      payload: { heightScale: 1, uploadedShape: { outline: { points: [], closed: false } } },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    result.current.resizeMesh(200, 100, 'bottom-right');

    expect(setTextDragPreview).toHaveBeenCalledWith(
      'layer-1',
      expect.objectContaining({
        warp: expect.objectContaining({
          payload: expect.objectContaining({ heightScale: 1 }),
        }),
      }),
    );
    expect(fitWrapHeightScale).not.toHaveBeenCalled();
  });

  it('wrap: the frame tracks the preview INK bounds, not the scaled box (no snap on release)', () => {
    wrapDragState.baseGeometry = { glyphs: [] } as never;
    wrapDragState.baseGeometryLayerId = 'layer-1';
    const { result, setMeasuredSize } = setup({
      isWrapWarp: true,
      payload: { heightScale: 1 },
      measuredSize: { width: 100, height: 50 },
      warpBounds: { x: 0, y: 0 },
    });
    result.current.snapshotMeshStart();
    // Uniform scale 3 → the scaled box would be 300×150, but the preview geometry
    // (mock transformGeometryToWrap bounds 200×100) is what the post-commit measure
    // will produce — pushing ink bounds avoids the release snap.
    result.current.resizeMesh(300, 150, 'bottom-right');
    expect(setMeasuredSize).toHaveBeenCalledWith({ width: 200, height: 100 });
  });

  // ── Uniform scale blend: the dominant-|delta| pick snapped the scale between
  // the two raw ratios the moment they crossed on a diagonal drag (text stepped
  // mid-drag). The blend is continuous: dominant feel, no steps. The tie (equal
  // ratios) still collapses to the plain ratio, so all legacy expectations hold. ──
  describe('uniform scale blend (no dominant-axis step)', () => {
    // w = (|dX| − |dY|) / (|dX| + |dY|), scale = rawX^((1+w)/2) · rawY^((1−w)/2)
    function blend(rawX: number, rawY: number): number {
      const dX = rawX - 1;
      const dY = rawY - 1;
      const tie = Math.abs(dX) + Math.abs(dY);
      const w = tie === 0 ? 0 : (Math.abs(dX) - Math.abs(dY)) / tie;
      return rawX ** ((1 + w) / 2) * rawY ** ((1 - w) / 2);
    }

    it('distort: splits the axes at the tie instead of picking the dominant', () => {
      const { result, setMeasuredSize } = setup({
        isDistortWarp: true,
        measuredSize: { width: 100, height: 50 },
        warpBounds: { x: 0, y: 0 },
      });
      result.current.snapshotMeshStart();
      // rawScaleX = 1.5, rawScaleY = 1.2 — the old pick was 1.5 (dominant),
      // the blend lands between: ≈ 1.40730.
      const scale = blend(1.5, 1.2);
      result.current.resizeMesh(150, 60, 'bottom-right');
      expect(setMeasuredSize).toHaveBeenCalledWith({
        width: expect.closeTo(100 * scale, 4),
        height: expect.closeTo(50 * scale, 4),
      });
      expect(setTextDragPreview).toHaveBeenCalledWith(
        'layer-1',
        expect.objectContaining({
          bounds: {
            width: expect.closeTo(100 * scale, 4),
            height: expect.closeTo(50 * scale, 4),
            rotation: 0,
          },
        }),
      );
    });

    it('wave: the blended scale drives font + stored box (dominant feel kept)', () => {
      const { result } = setup({
        isWaveWarp: true,
        payload: { heightScale: 1 },
        measuredSize: { width: 100, height: 50 },
        warpBounds: { x: 0, y: 0 },
      });
      result.current.snapshotMeshStart();
      // rawScaleX = 1.4, rawScaleY = 1.7 → the old pick was 1.7 for both axes;
      // the blend keeps a strong X-weight but splits: ≈ 1.5907.
      const scale = blend(1.4, 1.7);
      result.current.resizeMesh(140, 85, 'bottom-right');
      expect(setTextDragPreview).toHaveBeenCalledWith(
        'layer-1',
        expect.objectContaining({
          bounds: { width: 400 * scale, height: 400 * scale, rotation: 0 },
          font: { size: 40 * scale },
        }),
      );
    });

    it('sweeps the dominance crossing continuously (no step on a vertical-only move)', () => {
      const { result, setMeasuredSize } = setup({
        isDistortWarp: true,
        measuredSize: { width: 100, height: 50 },
        warpBounds: { x: 0, y: 0 },
      });
      result.current.snapshotMeshStart();
      // Width fixed at 150 (rawX = 1.5) while the height sweeps across the tie:
      // rawY = 1.3 → 1.5 → 1.6. The old pick was 1.5, 1.5, 1.6 — a flat-then-jump
      // step right after the tie. The blend rises smoothly through it.
      const scales = [blend(1.5, 1.3), blend(1.5, 1.5), blend(1.5, 1.6)];
      for (const [i, height] of [65, 75, 80].entries()) {
        result.current.resizeMesh(150, height, 'bottom-right');
        expect(setMeasuredSize).toHaveBeenLastCalledWith({
          width: expect.closeTo(100 * scales[i], 4),
          height: expect.closeTo(50 * scales[i], 4),
        });
      }
      // Monotone + small per-step deltas — the old sequence (1.5, 1.5, 1.6) had a
      // 0.1 jump at the third call for a pointer that only moved +5px.
      expect(scales[1]).toBeGreaterThan(scales[0]);
      expect(scales[2]).toBeGreaterThan(scales[1]);
      expect(scales[2] - scales[1]).toBeLessThan(0.1);
      expect(scales[1] - scales[0]).toBeLessThan(0.1);
    });
  });

  describe('wave: commit reuses the drag base (no release snap)', () => {
    const waveBase: never = {
      glyphs: [],
      lineRanges: [],
      paths: [],
      bounds: { x: 0, y: 0, width: 100, height: 50 },
      metrics: { ascent: 5, descent: 5, lineHeightPx: 20 },
    } as never;

    it('leaves the exact scaled base the preview warped, tagged with font + textKey', () => {
      waveDragState.baseGeometry = waveBase;
      waveDragState.baseGeometryLayerId = 'layer-1';
      const { result } = setup({
        isWaveWarp: true,
        payload: { heightScale: 1 },
        measuredSize: { width: 100, height: 50 },
        warpBounds: { x: 0, y: 0 },
      });
      result.current.snapshotMeshStart();
      // Scale 2 keeps the mocked scaleTextGeometry identity → commitBase is the
      // SAME object fed to transformGeometryToWave for the preview.
      result.current.resizeMesh(200, 100, 'bottom-right');

      expect(waveDragState.commitBase).not.toBeNull();
      expect(waveDragState.commitBase?.geometry).toBe(waveBase);
      expect(waveDragState.commitBase?.fontSize).toBe(80);
      const [previewBase] = transformGeometryToWave.mock.calls[0] as [unknown];
      expect(previewBase).toBe(waveBase);
    });

    it('a new drag clears the previous commit base before its first move', () => {
      waveDragState.commitBase = { geometry: waveBase, fontSize: 80, textKey: 'k' };
      const { result } = setup({
        isWaveWarp: true,
        payload: { heightScale: 1 },
        measuredSize: { width: 100, height: 50 },
        warpBounds: { x: 0, y: 0 },
      });
      result.current.snapshotMeshStart();
      expect(waveDragState.commitBase).toBeNull();
    });

    it('does not write a commit base without a live base geometry (fallback stays intact)', () => {
      waveDragState.baseGeometry = null;
      waveDragState.baseGeometryLayerId = null;
      const { result } = setup({
        isWaveWarp: true,
        payload: { heightScale: 1 },
        measuredSize: { width: 100, height: 50 },
        warpBounds: { x: 0, y: 0 },
      });
      result.current.snapshotMeshStart();
      result.current.resizeMesh(200, 100, 'bottom-right');
      expect(waveDragState.commitBase).toBeNull();
    });
  });

  // ── Rotation probe (closed-form: pin the corner's BOARD position) ──
  // The frame box rotates about its center, so a width/height change also moves
  // the pinned corner along the rotation arc. The shift solves
  //   layer.xy + warpBounds.xy + frame/2 + R(sign * frame/2) = const
  // for layer.xy. Setup: distort, warpBounds=(5,10), measuredSize=(100,50),
  // scale=2 (drag bottom-right → pin top-left, signX=signY=-1), startPos=(10,20).
  // Mocks: getDistortPointsLeft=0, Top=0 → cornerX=cornerY=0.
  //   newWarpBoundsX = 0 + (5-0)*2 = 10, newWarpBoundsY = 0 + (10-0)*2 = 20
  //   (old-new)wbX = 5 - 10 = -5, (old-new)wbY = 10 - 20 = -10
  //   oldFrameW = 100+16=116, newFrameW = 200+16=216 → (old-new)fW/2 = -50
  //   oldFrameH = 50+16=66, newFrameH = 100+16=116 → (old-new)fH/2 = -25
  //   shiftLayerX = (old-new)wbX + (old-new)fW/2*(1 + signX*cosθ) - signY*(old-new)fH/2*sinθ
  //   shiftLayerY = (old-new)wbY + (old-new)fH/2*(1 + signY*cosθ) + signX*(old-new)fW/2*sinθ
  describe('rotation shift (closed-form)', () => {
    const startW = 100;
    const startH = 50;
    const wbX = 5;
    const wbY = 10;
    const corner = 0;
    const scale = 2;
    const pad = 8;
    const oldFrameW = startW + 2 * pad;
    const oldFrameH = startH + 2 * pad;
    const newFrameW = startW * scale + 2 * pad;
    const newFrameH = startH * scale + 2 * pad;
    const newWbX = corner + (wbX - corner) * scale;
    const newWbY = corner + (wbY - corner) * scale;
    const dWbX = wbX - newWbX;
    const dWbY = wbY - newWbY;
    const dFrameW = oldFrameW - newFrameW;
    const dFrameH = oldFrameH - newFrameH;
    const signX = -1; // pinLeft (bottom-right anchor)
    const signY = -1; // pinTop

    it('distort θ=0°: closed-form collapses to ink-edge shift', () => {
      const { result } = setup({
        isDistortWarp: true,
        measuredSize: { width: startW, height: startH },
        warpBounds: { x: wbX, y: wbY },
        startPos: { x: 10, y: 20 },
        rotation: 0,
      });
      result.current.snapshotMeshStart();
      result.current.resizeMesh(200, 100, 'bottom-right');
      expect(setTextDragPreview).toHaveBeenCalledWith(
        'layer-1',
        expect.objectContaining({
          position: { x: 10 + -5, y: 20 + -10 },
        }),
      );
    });

    it('distort θ=90°: frame rotation arc accounted', () => {
      const { result } = setup({
        isDistortWarp: true,
        measuredSize: { width: startW, height: startH },
        warpBounds: { x: wbX, y: wbY },
        startPos: { x: 10, y: 20 },
        rotation: 90,
      });
      result.current.snapshotMeshStart();
      result.current.resizeMesh(200, 100, 'bottom-right');
      const cosT = 0;
      const sinT = 1;
      const shiftLayerX = dWbX + (dFrameW / 2) * (1 + signX * cosT) - (signY * dFrameH * sinT) / 2;
      const shiftLayerY = dWbY + (dFrameH / 2) * (1 + signY * cosT) + (signX * dFrameW * sinT) / 2;
      expect(setTextDragPreview).toHaveBeenCalledWith(
        'layer-1',
        expect.objectContaining({
          position: { x: 10 + shiftLayerX, y: 20 + shiftLayerY },
        }),
      );
    });

    it('distort θ=180°: frame rotation arc accounted', () => {
      const { result } = setup({
        isDistortWarp: true,
        measuredSize: { width: startW, height: startH },
        warpBounds: { x: wbX, y: wbY },
        startPos: { x: 10, y: 20 },
        rotation: 180,
      });
      result.current.snapshotMeshStart();
      result.current.resizeMesh(200, 100, 'bottom-right');
      const cosT = -1;
      const sinT = 0;
      const shiftLayerX = dWbX + (dFrameW / 2) * (1 + signX * cosT) - (signY * dFrameH * sinT) / 2;
      const shiftLayerY = dWbY + (dFrameH / 2) * (1 + signY * cosT) + (signX * dFrameW * sinT) / 2;
      const call = setTextDragPreview.mock.calls[0][1] as { position: { x: number; y: number } };
      expect(call.position.x).toBeCloseTo(10 + shiftLayerX, 5);
      expect(call.position.y).toBeCloseTo(20 + shiftLayerY, 5);
    });

    it('distort θ=45°: frame rotation arc accounted', () => {
      const { result } = setup({
        isDistortWarp: true,
        measuredSize: { width: startW, height: startH },
        warpBounds: { x: wbX, y: wbY },
        startPos: { x: 10, y: 20 },
        rotation: 45,
      });
      result.current.snapshotMeshStart();
      result.current.resizeMesh(200, 100, 'bottom-right');
      const cosT = Math.SQRT1_2;
      const sinT = Math.SQRT1_2;
      const shiftLayerX = dWbX + (dFrameW / 2) * (1 + signX * cosT) - (signY * dFrameH * sinT) / 2;
      const shiftLayerY = dWbY + (dFrameH / 2) * (1 + signY * cosT) + (signX * dFrameW * sinT) / 2;
      const call = setTextDragPreview.mock.calls[0][1] as { position: { x: number; y: number } };
      expect(call.position.x).toBeCloseTo(10 + shiftLayerX, 5);
      expect(call.position.y).toBeCloseTo(20 + shiftLayerY, 5);
    });
  });
});
