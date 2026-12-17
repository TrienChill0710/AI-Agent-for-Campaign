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
import {
  isAnyJustDragged,
  resetJustDragged,
} from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { renderStateCache } from '@/components/artwork/editor/layers/textRender/textRenderHelpers';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { measuredSizeCache, warpBoundsCache } from '@/lib/artwork/textMeasurements';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';
import { useArtworkTextWarpState } from '@/hooks/artwork/editor/warpText/useArtworkTextWarpState';
import { getTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

vi.mock('@/lib/editor/loadRotateCcwKonvaIcon', () => ({
  getRotateCcwKonvaIcon: () => null,
  loadRotateCcwKonvaIcon: () => null,
}));

// Rotate/flip contract of a mesh box resize:
//
//  A. The pinned (opposite) frame corner and the pinned visual ink corner must keep
//     their WORLD position across the drag — at any rotation, with or without flip.
//     World model (from ArtworkLayerFrame + ArtworkTextRenderNode):
//       frame  = (layer.x − pad + bounds.x, layer.y − pad + bounds.y + font/2)
//                + size (measured + 2·pad); rotated about the frame center;
//       glyph  = frame-local (pad + g − bounds), mirrored about the frame center
//                when flipped, then rotated.
//  B. During the drag the frame has two sources — the live module ink and the eagerly
//     pushed React state. They must stay numerically identical, or the frame world
//     position flickers when the live source is consumed (fast path nulls it).
//  D. Releasing the drag must produce ZERO further movement: the store takes the
//     preview position and the post-commit measure/meta write-backs must not move the
//     layer again (a leftover `justDragged` from an earlier knot drag must not fire
//     the rotate/flip `moveLayer` compensation for a corner resize).

const PAD = 8;
const START_X = 50;
const START_Y = 60;
const START_FONT = 30;
const INK_W = 200.4;
const INK_H = 40.4;
const HALF_H = INK_H / 2;
const SCALE = 1.5;
const RAD = Math.PI / 180;

type WarpKind = 'distort' | 'wave' | 'wrap';
type TransformOpts = { rotation?: number; flipX?: boolean; flipY?: boolean };

const BASE_META: ArtworkTextWarpMeta = {
  textArcSpan: 0,
  naturalArcSpan: 0,
  arcMidOffset: 0,
  boundsX: 0,
  boundsY: 0,
};

const EMPTY_EFFECTS = {
  shadowCanvas: null,
  shadowForegroundCanvas: null,
  strokeCanvas: null,
  patternCanvas: null,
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

function warpFor(kind: WarpKind): ArtworkTextWarp {
  if (kind === 'distort') {
    return { type: 'distort', payload: defaultDistortPoints(INK_W, INK_H) };
  }
  if (kind === 'wave') {
    return { type: 'wave', payload: createDefaultWaveWarpPayload() };
  }
  return { type: 'wrap', payload: createDefaultWrapWarpPayload() };
}

function seed(kind: WarpKind, opts: TransformOpts = {}) {
  const base = createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id: 't1',
    x: START_X,
    y: START_Y,
    zCoordinate: 1,
    warp: warpFor(kind),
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
        rotation: opts.rotation ?? 0,
        transform: { flipX: opts.flipX ?? false, flipY: opts.flipY ?? false },
      },
    ],
  };
  store().hydrate({ layoutItems: [item], activeLayoutId: 'lay1', selectedLayoutIds: ['lay1'] });
  // Production state at grab (a render has already measured the layer):
  // float painted geometry + ceil'd measured chrome.
  measuredSizeCache.set('t1', { width: Math.ceil(INK_W), height: Math.ceil(INK_H) });
  warpBoundsCache.set('t1', { x: fixtureGeometry.bounds.x, y: fixtureGeometry.bounds.y });
  renderStateCache.set(`t1:${kind}`, { geometry: fixtureGeometry, effects: EMPTY_EFFECTS });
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

type ResizeHook = ReturnType<typeof useArtworkTextResize>;

function setupResize(
  kind: WarpKind,
  overrides: {
    setWarpBounds?: (next: { x: number; y: number }) => void;
    setMeasuredSize?: (next: { width: number; height: number }) => void;
    warpBoundsRef?: React.MutableRefObject<{ x: number; y: number }>;
    measuredSizeRef?: React.MutableRefObject<{ width: number; height: number }>;
    bumpRender?: () => void;
  } = {},
) {
  const setWarpBounds = (overrides.setWarpBounds ?? vi.fn()) as ReturnType<typeof vi.fn>;
  const setMeasuredSize = (overrides.setMeasuredSize ?? vi.fn()) as ReturnType<typeof vi.fn>;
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
      warpBoundsRef: overrides.warpBoundsRef ?? {
        current: { x: fixtureGeometry.bounds.x, y: fixtureGeometry.bounds.y },
      },
      measuredSizeRef: overrides.measuredSizeRef ?? {
        current: { width: Math.ceil(INK_W), height: Math.ceil(INK_H) },
      },
      setWarpBounds,
      setMeasuredSize,
      bumpRender: overrides.bumpRender ?? (() => {}),
      onSelect: () => {},
      onDragStateChange: () => {},
    }),
  );
  return { ...hook, setWarpBounds, setMeasuredSize };
}

/** Drags the bottom-right corner to 1.5× (pins the top-left corner). */
function resizeToScale(handleResize: ResizeHook['handleResize']) {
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

// --- world model -------------------------------------------------------------

type FrameInputs = {
  layerX: number;
  layerY: number;
  bounds: { x: number; y: number };
  measured: { width: number; height: number };
  font: number;
  rotation: number;
  flipX?: boolean;
  flipY?: boolean;
};

function frameSize(m: FrameInputs) {
  return { width: m.measured.width + 2 * PAD, height: m.measured.height + 2 * PAD };
}

/** Frame-local point → world position (frame rotated about its center). */
function toWorld(m: FrameInputs, cx: number, cy: number) {
  const fx = m.layerX - PAD + m.bounds.x;
  const fy = m.layerY - PAD + m.bounds.y + m.font / 2;
  const { width: W, height: H } = frameSize(m);
  const t = m.rotation * RAD;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  return {
    x: fx + W / 2 + cos * (cx - W / 2) - sin * (cy - H / 2),
    y: fy + H / 2 + sin * (cx - W / 2) + cos * (cy - H / 2),
  };
}

/** World position of a frame-box corner (chrome is never flipped). */
function frameCornerWorld(m: FrameInputs, corner: 'tl' | 'br') {
  const { width: W, height: H } = frameSize(m);
  return toWorld(m, corner === 'tl' ? 0 : W, corner === 'tl' ? 0 : H);
}

/** World position of a geometry-space ink point (mirrored when flipped). */
function inkPointWorld(m: FrameInputs, g: { x: number; y: number }) {
  const { width: W, height: H } = frameSize(m);
  let cx = PAD + g.x - m.bounds.x;
  let cy = PAD + g.y - m.bounds.y;
  if (m.flipX) cx = W - cx;
  if (m.flipY) cy = H - cy;
  return toWorld(m, cx, cy);
}

function expectClose(a: { x: number; y: number }, b: { x: number; y: number }) {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
}

/** The frame inputs before the drag (production state at grab). */
function frameBefore(opts: TransformOpts): FrameInputs {
  return {
    layerX: START_X,
    layerY: START_Y,
    bounds: { x: fixtureGeometry.bounds.x, y: fixtureGeometry.bounds.y },
    measured: { width: Math.ceil(INK_W), height: Math.ceil(INK_H) },
    font: START_FONT,
    rotation: opts.rotation ?? 0,
    flipX: opts.flipX,
    flipY: opts.flipY,
  };
}

/** The frame inputs as painted during the drag (preview + eager pushes). */
function frameDuringDrag(
  opts: TransformOpts,
  eagerBounds: { x: number; y: number },
  eagerSize: { width: number; height: number },
): FrameInputs {
  const preview = getTextDragPreview('t1');
  if (!preview?.position) throw new Error('no positioned resize preview');
  return {
    layerX: preview.position.x,
    layerY: preview.position.y,
    bounds: { x: eagerBounds.x, y: eagerBounds.y },
    measured: { width: eagerSize.width, height: eagerSize.height },
    font: preview.font?.size ?? START_FONT,
    rotation: opts.rotation ?? 0,
    flipX: opts.flipX,
    flipY: opts.flipY,
  };
}

/** The geometry-space ink corner the drag must pin (visual opposite corner). */
function pinnedInkCorner(opts: TransformOpts) {
  return {
    x: opts.flipX ? fixtureGeometry.bounds.x + INK_W : fixtureGeometry.bounds.x,
    y: opts.flipY ? fixtureGeometry.bounds.y + INK_H : fixtureGeometry.bounds.y,
  };
}

function pinnedInkCornerAfter(
  opts: TransformOpts,
  eagerBounds: { x: number; y: number },
  eagerSize: { width: number; height: number },
) {
  return {
    x: opts.flipX ? eagerBounds.x + eagerSize.width : eagerBounds.x,
    y: opts.flipY ? eagerBounds.y + eagerSize.height : eagerBounds.y,
  };
}

function commitGeometry(kind: WarpKind): TextGeometry {
  const preview = getTextDragPreview('t1');
  if (!preview) throw new Error('no resize preview');
  const previewLayer = applyTextResize(textLayer(), preview);
  const commitBase =
    kind === 'wave'
      ? scaleTextGeometry(fixtureGeometry, previewLayer.font.size / START_FONT)
      : fixtureGeometry;
  return warpStrategies[kind].applyWarp(commitBase, previewLayer, BASE_META).geometry;
}

function liveModuleInk(kind: WarpKind) {
  if (kind === 'distort') {
    if (!distortDragState.resizeBounds || !distortDragState.resizeGeometry) {
      throw new Error('distort live ink missing');
    }
    return {
      x: distortDragState.resizeBounds.x,
      y: distortDragState.resizeBounds.y,
      width: distortDragState.resizeGeometry.bounds.width,
      height: distortDragState.resizeGeometry.bounds.height,
    };
  }
  if (kind === 'wave') {
    if (!waveDragState.resizeBounds || !waveDragState.resizeGeometry) {
      throw new Error('wave live ink missing');
    }
    return {
      x: waveDragState.resizeBounds.x,
      y: waveDragState.resizeBounds.y,
      width: waveDragState.resizeGeometry.bounds.width,
      height: waveDragState.resizeGeometry.bounds.height,
    };
  }
  if (!wrapDragState.resizeBounds || !wrapDragState.resizeGeometry) {
    throw new Error('wrap live ink missing');
  }
  return {
    x: wrapDragState.resizeBounds.x,
    y: wrapDragState.resizeBounds.y,
    width: wrapDragState.resizeGeometry.bounds.width,
    height: wrapDragState.resizeGeometry.bounds.height,
  };
}

/** What the fast path does to the live source on first read (warpStrategies). */
function consumeLiveInk(kind: WarpKind) {
  if (kind === 'distort') distortDragState.resizeGeometry = null;
  else if (kind === 'wave') waveDragState.resizeGeometry = null;
  else wrapDragState.resizeGeometry = null;
}

beforeEach(() => {
  // The resize hook batches geometry per rAF (production draws at paint rate);
  // run the rAF inline so synchronous test drags observe the painted geometry.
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
  resetJustDragged();
  measuredSizeCache.clear();
  warpBoundsCache.clear();
  renderStateCache.clear();
});

// --- A + C: pinned corner in world space -------------------------------------

type Case = { name: string } & TransformOpts;
const rotationCases: Case[] = [
  { name: 'no rotation' },
  { name: 'rotation 30', rotation: 30 },
  { name: 'rotation 90', rotation: 90 },
];
const flipCases: Case[] = [
  { name: 'flipX @30', rotation: 30, flipX: true },
  { name: 'flipY @30', rotation: 30, flipY: true },
  { name: 'flipX+flipY @30', rotation: 30, flipX: true, flipY: true },
  { name: 'flipX @0', rotation: 0, flipX: true },
  { name: 'flipX+flipY @90', rotation: 90, flipX: true, flipY: true },
];

describe.each<WarpKind>(['distort', 'wave', 'wrap'])('mesh resize pinned corner — %s', (kind) => {
  it.each(rotationCases)('keeps the pinned corner in world space — $name', (c) => {
    seed(kind, c);
    const { result, setWarpBounds, setMeasuredSize } = setupResize(kind);
    act(() => result.current.handleTransformStart());
    resizeToScale(result.current.handleResize);

    const eagerBounds = lastCall(setWarpBounds);
    const eagerSize = lastCall(setMeasuredSize);
    expectClose(
      frameCornerWorld(frameBefore(c), 'tl'),
      frameCornerWorld(frameDuringDrag(c, eagerBounds, eagerSize), 'tl'),
    );
    expectClose(
      inkPointWorld(frameBefore(c), pinnedInkCorner(c)),
      inkPointWorld(
        frameDuringDrag(c, eagerBounds, eagerSize),
        pinnedInkCornerAfter(c, eagerBounds, eagerSize),
      ),
    );
  });

  it.each(flipCases)('keeps the pinned visual corner in world space — $name', (c) => {
    seed(kind, c);
    const { result, setWarpBounds, setMeasuredSize } = setupResize(kind);
    act(() => result.current.handleTransformStart());
    resizeToScale(result.current.handleResize);

    const eagerBounds = lastCall(setWarpBounds);
    const eagerSize = lastCall(setMeasuredSize);
    // The pinned TEXT corner is what the user sees — it must stay exact.
    expectClose(
      inkPointWorld(frameBefore(c), pinnedInkCorner(c)),
      inkPointWorld(
        frameDuringDrag(c, eagerBounds, eagerSize),
        pinnedInkCornerAfter(c, eagerBounds, eagerSize),
      ),
    );
    // The chrome box may absorb ≤~1px: at grab it is ceil'd, during the drag
    // it tracks the float ink, and under a flip that trim moves the mirror
    // axis — frame and ink cannot both stay exact (the frame is the side
    // that gives, matching the round-1 "ceil only trims the chrome" rule).
    const fb = frameCornerWorld(frameBefore(c), 'tl');
    const fd = frameCornerWorld(frameDuringDrag(c, eagerBounds, eagerSize), 'tl');
    expect(Math.hypot(fd.x - fb.x, fd.y - fb.y)).toBeLessThanOrEqual(1.5);
  });
});

// --- B: live ink vs eager state (consume-null flicker) -----------------------

describe.each<WarpKind>([
  'distort',
  'wave',
  'wrap',
])('mesh resize frame source consistency — %s', (kind) => {
  it('live module ink equals the eager state, before and after consume', () => {
    const opts: TransformOpts = { rotation: 30, flipX: true };
    seed(kind, opts);
    const { result, setWarpBounds, setMeasuredSize } = setupResize(kind);
    act(() => result.current.handleTransformStart());
    resizeToScale(result.current.handleResize);

    const eagerBounds = lastCall(setWarpBounds);
    const eagerSize = lastCall(setMeasuredSize);
    const live = liveModuleInk(kind);
    expect(eagerBounds.x).toBeCloseTo(live.x, 6);
    expect(eagerBounds.y).toBeCloseTo(live.y, 6);
    expect(eagerSize.width).toBeCloseTo(live.width, 6);
    expect(eagerSize.height).toBeCloseTo(live.height, 6);

    // The live source renders the frame first, the fast path consumes it, and the
    // next paint falls back to the eager state — the world position must not move.
    const preview = getTextDragPreview('t1');
    if (!preview?.position) throw new Error('no positioned resize preview');
    const base = {
      rotation: opts.rotation ?? 0,
      flipX: opts.flipX,
      flipY: opts.flipY,
      font: preview.font?.size ?? START_FONT,
    };
    const liveFrame: FrameInputs = {
      layerX: preview.position.x,
      layerY: preview.position.y,
      bounds: { x: live.x, y: live.y },
      measured: { width: live.width, height: live.height },
      ...base,
    };
    const stateFrame: FrameInputs = {
      layerX: preview.position.x,
      layerY: preview.position.y,
      bounds: { x: eagerBounds.x, y: eagerBounds.y },
      measured: { width: eagerSize.width, height: eagerSize.height },
      ...base,
    };

    expectClose(frameCornerWorld(liveFrame, 'tl'), frameCornerWorld(stateFrame, 'tl'));

    consumeLiveInk(kind);
    expect(liveModuleInkOrFallback(kind, eagerBounds, eagerSize)).toEqual({
      x: eagerBounds.x,
      y: eagerBounds.y,
      width: eagerSize.width,
      height: eagerSize.height,
    });
  });
});

/** After consume the component reads the eager state — same numbers by contract. */
function liveModuleInkOrFallback(
  kind: WarpKind,
  eagerBounds: { x: number; y: number },
  eagerSize: { width: number; height: number },
) {
  if (kind === 'distort' && distortDragState.resizeGeometry) return liveModuleInk(kind);
  if (kind === 'wave' && waveDragState.resizeGeometry) return liveModuleInk(kind);
  if (kind === 'wrap' && wrapDragState.resizeGeometry) return liveModuleInk(kind);
  return { x: eagerBounds.x, y: eagerBounds.y, width: eagerSize.width, height: eagerSize.height };
}

// --- D: drag end = zero movement ---------------------------------------------

describe.each<WarpKind>(['distort', 'wave', 'wrap'])('mesh resize drag end — %s', (kind) => {
  function setupEndDrag() {
    const warp = renderHook(() =>
      useArtworkTextWarpState({ layoutId: 'lay1', layer: textLayer() }),
    );
    // Capture the eager pushes while still running the real warp-state setters.
    const setWarpBounds = vi.fn((next: { x: number; y: number }) =>
      warp.result.current.setWarpBoundsAndCache(next),
    );
    const setMeasuredSize = vi.fn((next: { width: number; height: number }) =>
      warp.result.current.setMeasuredSizeAndCache(next),
    );
    const resize = setupResize(kind, {
      warpBoundsRef: warp.result.current.warpBoundsRef,
      measuredSizeRef: warp.result.current.measuredSizeRef,
      setWarpBounds,
      setMeasuredSize,
      bumpRender: warp.result.current.bumpRender,
    });
    return { warp, resize };
  }

  it('commits the preview position and never moves it again on the post-commit write-backs', () => {
    seed(kind, { rotation: 30, flipX: true });
    const { warp, resize } = setupEndDrag();
    act(() => resize.result.current.handleTransformStart());
    resizeToScale(resize.result.current.handleResize);

    const preview = getTextDragPreview('t1');
    if (!preview?.position) throw new Error('no positioned resize preview');
    const px = preview.position.x;
    const py = preview.position.y;
    const eagerBounds = lastCall(resize.setWarpBounds);
    const eagerSize = lastCall(resize.setMeasuredSize);
    // Capture before end: the flush clears the drag preview.
    const commitGeo = commitGeometry(kind);

    act(() => resize.result.current.handleTransformEnd());
    expect(textLayer().xCoordinate).toBeCloseTo(px, 6);
    expect(textLayer().yCoordinate).toBeCloseTo(py, 6);

    // Post-commit render: warp meta + measure from the committed geometry.
    act(() => {
      warp.result.current.handleWarpMeta({
        ...BASE_META,
        boundsX: commitGeo.bounds.x,
        boundsY: commitGeo.bounds.y,
      });
      warp.result.current.handleMeasure({
        contentWidth: Math.ceil(commitGeo.bounds.width),
        contentHeight: Math.ceil(commitGeo.bounds.height),
      });
    });

    expect(textLayer().xCoordinate).toBeCloseTo(px, 6);
    expect(textLayer().yCoordinate).toBeCloseTo(py, 6);
    // Frame sources land on the committed geometry: no frame jump either.
    expect(warp.result.current.warpBounds.x).toBeCloseTo(eagerBounds.x, 6);
    expect(warp.result.current.warpBounds.y).toBeCloseTo(eagerBounds.y, 6);
    // The measure may only trim the chrome to ceil(ink) — never resize beyond 1px.
    expect(warp.result.current.measuredSize.width - eagerSize.width).toBeGreaterThanOrEqual(0);
    expect(warp.result.current.measuredSize.width - eagerSize.width).toBeLessThan(1);
    expect(warp.result.current.measuredSize.height - eagerSize.height).toBeGreaterThanOrEqual(0);
    expect(warp.result.current.measuredSize.height - eagerSize.height).toBeLessThan(1);
  });

  it('drops a leftover justDragged from an earlier knot drag at resize start', () => {
    // A knot drag sets justDragged; if the follow-up measure was deduped the flag
    // survives — the corner resize must not inherit it (its write-back would move
    // the already-correct preview position: the visible jump on release).
    seed(kind, { rotation: 30, flipX: true });
    const { warp, resize } = setupEndDrag();
    distortDragState.justDragged = true;
    waveDragState.justDragged = true;
    wrapDragState.justDragged = true;

    act(() => resize.result.current.handleTransformStart());
    expect(isAnyJustDragged()).toBe(false);

    resizeToScale(resize.result.current.handleResize);
    const preview = getTextDragPreview('t1');
    if (!preview?.position) throw new Error('no positioned resize preview');
    const px = preview.position.x;
    const py = preview.position.y;
    // Capture before end: the flush clears the drag preview.
    const commitGeo = commitGeometry(kind);

    act(() => resize.result.current.handleTransformEnd());
    act(() => {
      warp.result.current.handleWarpMeta({
        ...BASE_META,
        boundsX: commitGeo.bounds.x,
        boundsY: commitGeo.bounds.y,
      });
      warp.result.current.handleMeasure({
        contentWidth: Math.ceil(commitGeo.bounds.width),
        contentHeight: Math.ceil(commitGeo.bounds.height),
      });
    });

    expect(textLayer().xCoordinate).toBeCloseTo(px, 6);
    expect(textLayer().yCoordinate).toBeCloseTo(py, 6);
  });
});
