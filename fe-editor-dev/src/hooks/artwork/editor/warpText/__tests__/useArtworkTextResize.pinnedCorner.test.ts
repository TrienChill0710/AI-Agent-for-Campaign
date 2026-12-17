import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTextResize } from '@makeit-pod/core/artwork/layers/text/commands';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { createDefaultWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { createDefaultWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import { scaleTextGeometry } from '@makeit-pod/core/artwork/layers/text/warp/engine/geometryUtils';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import { warpStrategies } from '@/components/artwork/editor/layers/textRender/warpStrategies';
import type { ArtworkTextWarpMeta } from '@/components/artwork/editor/layers/textRender/ArtworkTextRenderNode';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';
import { getTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

// Pinned-corner contract of a mesh box resize: the eager warpBounds/measure the
// resize pushes during the drag MUST equal what the commit render measures from
// the same geometry — otherwise the opposite corner creeps while dragging (the
// frame is pinned to integer-scaled estimates while the ink scales by the real
// float factor) and jumps again when the release re-measures.

const PAD = 8;
const START_X = 50;
const START_Y = 60;
const START_FONT = 30;
// Fractional ink so ceil(ink) ≠ ink and any integer-scale estimate is catchable.
const INK_W = 200.4;
const INK_H = 40.4;
const HALF_H = INK_H / 2;
const SCALE = 1.5;

type WarpKind = 'distort' | 'wave' | 'wrap';

const BASE_META: ArtworkTextWarpMeta = {
  textArcSpan: 0,
  naturalArcSpan: 0,
  arcMidOffset: 0,
  boundsX: 0,
  boundsY: 0,
};

const rectPath = [
  { type: 'M' as const, x: 0, y: -HALF_H },
  { type: 'L' as const, x: INK_W, y: -HALF_H },
  { type: 'L' as const, x: INK_W, y: HALF_H },
  { type: 'L' as const, x: 0, y: HALF_H },
];
const fixtureGeometry: TextGeometry = {
  glyphs: [{ glyphId: 1, char: 'A', x: 0, y: 0, advance: INK_W, path: rectPath }],
  lineRanges: [{ start: 0, end: 1, width: INK_W }],
  paths: [rectPath],
  bounds: { x: 0, y: -HALF_H, width: INK_W, height: INK_H },
  metrics: { ascent: HALF_H, descent: HALF_H, lineHeightPx: INK_H },
};

const store = () => useArtworkEditorStore.getState();
const textLayer = () =>
  (store().layoutItems[0].layers ?? [])[0] as ReturnType<typeof createDefaultArtworkTextLayer>;

function warpFor(kind: WarpKind, extraKnots = false): ArtworkTextWarp {
  if (kind === 'distort') {
    return { type: 'distort', payload: defaultDistortPoints(INK_W, INK_H) };
  }
  if (kind === 'wave') {
    return { type: 'wave', payload: createDefaultWaveWarpPayload() };
  }
  return {
    type: 'wrap',
    payload: {
      ...createDefaultWrapWarpPayload(),
      ...(extraKnots
        ? {
            extraKnots: [
              {
                edge: 'top' as const,
                id: 'e1',
                point: { x: INK_W / 2, y: -HALF_H },
                handleIn: { x: -10, y: 0 },
                handleOut: { x: 10, y: 0 },
              },
            ],
          }
        : {}),
    },
  };
}

function seed(kind: WarpKind, { wrapExtraKnots = false } = {}) {
  const base = createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id: 't1',
    x: START_X,
    y: START_Y,
    zCoordinate: 1,
    warp: warpFor(kind, wrapExtraKnots),
  });
  const item: ArtworkLayoutItem = {
    id: 'lay1',
    name: 'lay1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [
      {
        ...base,
        width: INK_W,
        height: INK_H,
        font: { ...base.font, size: START_FONT },
      },
    ],
  };
  store().hydrate({ layoutItems: [item], activeLayoutId: 'lay1', selectedLayoutIds: ['lay1'] });
}

function shownLayer() {
  const preview = getTextDragPreview('t1');
  return preview ? applyTextResize(textLayer(), preview) : textLayer();
}

function seedBase(kind: WarpKind, geometry: TextGeometry) {
  if (kind === 'distort') {
    distortDragState.baseGeometry = geometry;
    distortDragState.baseGeometryLayerId = 't1';
  } else if (kind === 'wave') {
    waveDragState.baseGeometry = geometry;
    waveDragState.baseGeometryLayerId = 't1';
  } else {
    wrapDragState.baseGeometry = geometry;
    wrapDragState.baseGeometryLayerId = 't1';
  }
}

function setup(kind: WarpKind) {
  const setWarpBounds = vi.fn();
  const setMeasuredSize = vi.fn();
  seedBase(kind, fixtureGeometry);
  const hook = renderHook(() =>
    useArtworkTextResize({
      layoutId: 'lay1',
      layer: shownLayer(),
      isDistortWarp: kind === 'distort',
      isWaveWarp: kind === 'wave',
      isWrapWarp: kind === 'wrap',
      isMeshWarp: true,
      padLeft: PAD,
      padRight: PAD,
      padTop: PAD,
      padBottom: PAD,
      // Production state at grab: warpBounds = the true (float) ink origin,
      // measuredSize = the ceil'd ink the last render measured.
      warpBoundsRef: { current: { x: fixtureGeometry.bounds.x, y: fixtureGeometry.bounds.y } },
      measuredSizeRef: { current: { width: Math.ceil(INK_W), height: Math.ceil(INK_H) } },
      setWarpBounds,
      setMeasuredSize,
      bumpRender: () => {},
      onSelect: () => {},
      onDragStateChange: () => {},
    }),
  );
  return { ...hook, setWarpBounds, setMeasuredSize };
}

/** Drags the bottom-right corner to 1.5× (pins the top-left corner). */
function resizeToScale(
  handleResize: ReturnType<typeof setup>['result']['current']['handleResize'],
) {
  act(() =>
    handleResize(
      Math.ceil(INK_W) * SCALE + 2 * PAD,
      Math.ceil(INK_H) * SCALE + 2 * PAD,
      0,
      0,
      'bottom-right',
    ),
  );
}

function lastCall(fn: ReturnType<typeof vi.fn>): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const args = fn.mock.calls.at(-1) as unknown[] | undefined;
  if (!args) throw new Error('setter not called');
  // Bounds pushes carry x/y only, size pushes width/height only; callers read
  // the fields matching the setter they called.
  return args[0] as { x: number; y: number; width: number; height: number };
}

// The resize hook batches geometry per rAF (production draws at paint rate); run
// the rAF inline so the tests' synchronous drags observe the painted geometry.
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(performance.now());
    return 1;
  });
  distortDragState.baseGeometry = null;
  distortDragState.baseGeometryLayerId = null;
  distortDragState.resizeGeometry = null;
  distortDragState.resizeBounds = { x: 0, y: 0 };
  distortDragState.resizeActive = false;
  distortDragState.resizeLayerId = null;
  waveDragState.baseGeometry = null;
  waveDragState.baseGeometryLayerId = null;
  waveDragState.resizeGeometry = null;
  waveDragState.resizeBounds = { x: 0, y: 0 };
  waveDragState.resizeFontSize = 0;
  waveDragState.resizeLayerId = null;
  wrapDragState.baseGeometry = null;
  wrapDragState.baseGeometryLayerId = null;
  wrapDragState.resizeGeometry = null;
  wrapDragState.resizeBounds = { x: 0, y: 0 };
  wrapDragState.resizeActive = false;
  wrapDragState.resizeLayerId = null;
});

describe.each<WarpKind>([
  'distort',
  'wave',
  'wrap',
])('mesh box resize pinned corner — %s', (kind) => {
  it('eager warpBounds/measure equal the commit render geometry', () => {
    seed(kind);
    const { result, setWarpBounds, setMeasuredSize } = setup(kind);
    act(() => result.current.handleTransformStart());
    resizeToScale(result.current.handleResize);

    const preview = getTextDragPreview('t1');
    if (!preview) throw new Error('no resize preview');
    const previewLayer = applyTextResize(textLayer(), preview);
    // The commit render reuses the preview's base (mesh warps keep the cached
    // base across the commit; wave's font change is a linear re-scale, which
    // is what the preview warped too).
    const commitBase =
      kind === 'wave'
        ? scaleTextGeometry(fixtureGeometry, previewLayer.font.size / START_FONT)
        : fixtureGeometry;
    const commitGeo = warpStrategies[kind].applyWarp(commitBase, previewLayer, BASE_META).geometry;

    const eagerBounds = lastCall(setWarpBounds);
    const eagerSize = lastCall(setMeasuredSize);
    expect(eagerBounds.x).toBeCloseTo(commitGeo.bounds.x, 6);
    expect(eagerBounds.y).toBeCloseTo(commitGeo.bounds.y, 6);
    expect(eagerSize.width).toBeCloseTo(commitGeo.bounds.width, 6);
    expect(eagerSize.height).toBeCloseTo(commitGeo.bounds.height, 6);
  });

  it('keeps the pinned top-left corner while dragging', () => {
    seed(kind);
    const { result, setWarpBounds, setMeasuredSize } = setup(kind);
    act(() => result.current.handleTransformStart());
    resizeToScale(result.current.handleResize);

    const preview = getTextDragPreview('t1');
    if (!preview?.position) throw new Error('no positioned resize preview');
    const eagerBounds = lastCall(setWarpBounds);
    const eagerSize = lastCall(setMeasuredSize);
    // Frame left = layer.x − padLeft + warpBounds.x: the pad cancels, so the
    // pinned edge is layer.x + warpBounds.x. Frame top likewise carries the
    // mesh default-bounds −fontSize/2, countered by the extraShift terms.
    expect(preview.position.x + eagerBounds.x).toBeCloseTo(START_X + fixtureGeometry.bounds.x, 6);
    const newFont = preview.font?.size ?? START_FONT;
    expect(preview.position.y + eagerBounds.y + newFont / 2).toBeCloseTo(
      START_Y + fixtureGeometry.bounds.y + START_FONT / 2,
      6,
    );
    // The eager size is the float ink — an integer-scaled box here is what
    // made the drawn ink creep against the pinned frame while dragging.
    expect(eagerSize.width % 1).not.toBe(0);
  });
});

describe('wrap resize — extra knots', () => {
  it('resolves extras with the NEW heightScale so the preview matches the commit', () => {
    seed('wrap', { wrapExtraKnots: true });
    const { result, setWarpBounds, setMeasuredSize } = setup('wrap');
    act(() => result.current.handleTransformStart());
    resizeToScale(result.current.handleResize);

    const preview = getTextDragPreview('t1');
    if (!preview) throw new Error('no resize preview');
    const previewLayer = applyTextResize(textLayer(), preview);
    const commitGeo = warpStrategies.wrap.applyWarp(
      fixtureGeometry,
      previewLayer,
      BASE_META,
    ).geometry;

    expect(lastCall(setWarpBounds).x).toBeCloseTo(commitGeo.bounds.x, 6);
    expect(lastCall(setWarpBounds).y).toBeCloseTo(commitGeo.bounds.y, 6);
    expect(lastCall(setMeasuredSize).width).toBeCloseTo(commitGeo.bounds.width, 6);
    expect(lastCall(setMeasuredSize).height).toBeCloseTo(commitGeo.bounds.height, 6);
  });
});
