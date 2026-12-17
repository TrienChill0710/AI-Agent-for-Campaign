import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { normalizeArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/normalize';
import {
  createDefaultWrapWarpPayload,
  DEFAULT_WRAP_TEXT_CURVE,
  DEFAULT_WRAP_TEXT_PRESET,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import type {
  ArtworkTextWarp,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

const store = () => useArtworkEditorStore.getState();
const byId = (id: string) => store().layoutItems.find((l) => l.id === id);
const firstLayer = (layoutId: string) => {
  const layoutItem = byId(layoutId);
  const l = layoutItem?.layers?.[0];
  if (!l || !('warp' in l)) throw new Error('text layer not found');
  return l as { id: string; warp: ArtworkTextWarp };
};

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1', zCoordinate: 1 })]);
});

/** Build a minimal API DTO whose `config.warp` is the given raw warp object. */
function apiLayer(warpRaw: Record<string, unknown>) {
  return {
    id: 1,
    type: 'TEXT' as const,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 100,
    height: 20,
    rotation: 0,
    opacity: 100,
    zCoordinate: 1,
    assetId: undefined,
    config: { warp: warpRaw },
  };
}

// ---------------------------------------------------------------------------
// createDefaultWrapWarpPayload (US-07D AC1)
// ---------------------------------------------------------------------------
describe('createDefaultWrapWarpPayload (US-07D AC1)', () => {
  it('returns Bow Tie preset at Curve 100, normal mode, no edits', () => {
    const p = createDefaultWrapWarpPayload();
    expect(p.preset).toBe(DEFAULT_WRAP_TEXT_PRESET);
    expect(p.curve).toBe(DEFAULT_WRAP_TEXT_CURVE);
    expect(p.mode).toBe('normal');
    expect(p.customKnots).toBeUndefined();
    expect(p.uploadedShape).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// normalizeArtworkTextLayer — wrap parse (persistence normalization)
// ---------------------------------------------------------------------------
describe('normalizeArtworkTextLayer — wrap (US-07D)', () => {
  it('creates a default wrap payload when warp.type is wrap but payload is missing', () => {
    const layer = normalizeArtworkTextLayer(artworkTextWarps, apiLayer({ type: 'wrap' }));
    expect(layer.warp.type).toBe('wrap');
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.preset).toBe(DEFAULT_WRAP_TEXT_PRESET);
    expect(p.curve).toBe(DEFAULT_WRAP_TEXT_CURVE);
  });

  it('round-trips a full wrap payload', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          mode: 'transform',
          preset: 'arch',
          curve: 50,
          uploadedShape: { name: 'shape.png', knots: makeKnots() },
        },
      }),
    );
    expect(layer.warp.type).toBe('wrap');
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.mode).toBe('transform');
    expect(p.preset).toBe('arch');
    expect(p.curve).toBe(50);
    expect(p.uploadedShape?.name).toBe('shape.png');
    expect(p.uploadedShape?.knots).toHaveLength(6);
  });

  it('round-trips uploadedShape.fileUrl and assetId (US-07D AC4)', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: {
            name: 'star.svg',
            knots: makeKnots(),
            assetId: '42',
            fileUrl: 'https://cdn.example.com/shapes/star.svg',
          },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape?.assetId).toBe('42');
    expect(p.uploadedShape?.fileUrl).toBe('https://cdn.example.com/shapes/star.svg');
  });

  it('merges missing fields with defaults', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ type: 'wrap', payload: { preset: 'bubble' } }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.preset).toBe('bubble');
    expect(p.curve).toBe(DEFAULT_WRAP_TEXT_CURVE);
    expect(p.mode).toBe('normal');
  });

  it('clamps an out-of-range curve', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ type: 'wrap', payload: { preset: 'bubble', curve: 200 } }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.curve).toBe(100);
  });

  it('falls back to bow-tie for an unknown preset', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ type: 'wrap', payload: { preset: 'unknown' } }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.preset).toBe(DEFAULT_WRAP_TEXT_PRESET);
  });

  it('preserves customKnots when valid 6-element array', () => {
    const knots = makeKnots();
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ type: 'wrap', payload: { preset: 'bubble', curve: 100, customKnots: knots } }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.customKnots).toHaveLength(6);
  });

  it('drops customKnots when not exactly 6 knots', () => {
    const badKnots = makeKnots().slice(0, 3);
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ type: 'wrap', payload: { preset: 'bubble', curve: 100, customKnots: badKnots } }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.customKnots).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// addTextLayer with wrap warp (US-07D AC1)
// ---------------------------------------------------------------------------
describe('addTextLayer — wrap (US-07D AC1)', () => {
  it('creates a wrap layer that is selected on the active layout', () => {
    const warp: ArtworkTextWarp = { type: 'wrap', payload: createDefaultWrapWarpPayload() };
    const id = store().addTextLayer('layout-1', 50, 50, { warp });
    expect(id).toBeTruthy();
    const layer = firstLayer('layout-1');
    expect(layer.id).toBe(id);
    expect(layer.warp.type).toBe('wrap');
    expect(store().selectedLayers.map((s) => s.id)).toContain(id);
  });
});

// ---------------------------------------------------------------------------
// updateTextWarp — wrap payload mutation (US-07D AC8)
// ---------------------------------------------------------------------------
describe('updateTextWarp — wrap (US-07D AC8)', () => {
  it('updates the wrap payload and commits to undo history', () => {
    const warp: ArtworkTextWarp = { type: 'wrap', payload: createDefaultWrapWarpPayload() };
    const id = store().addTextLayer('layout-1', 50, 50, { warp });
    expect(id).not.toBeNull();
    const next: ArtworkTextWarp = {
      type: 'wrap',
      payload: { mode: 'normal', preset: 'arch', curve: 80 },
    };
    store().updateTextWarp('layout-1', id as string, next);
    store().commitCanvas();
    const layer = firstLayer('layout-1');
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.preset).toBe('arch');
    expect(p.curve).toBe(80);
  });

  it('undo reverts the wrap payload to the previous state', () => {
    const warp: ArtworkTextWarp = { type: 'wrap', payload: createDefaultWrapWarpPayload() };
    const id = store().addTextLayer('layout-1', 50, 50, { warp });
    expect(id).not.toBeNull();
    store().commitCanvas();
    store().updateTextWarp('layout-1', id as string, {
      type: 'wrap',
      payload: { mode: 'normal', preset: 'bubble', curve: 60 },
    });
    store().commitCanvas();
    store().undo();
    const p = firstLayer('layout-1').warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.preset).toBe(DEFAULT_WRAP_TEXT_PRESET);
  });
});

// ---------------------------------------------------------------------------
// uploadedShape.outline — dense polygon (US-07D v1.4 — Shape Infill)
// ---------------------------------------------------------------------------
describe('uploadedShape.outline (US-07D v1.4)', () => {
  function makeOutline() {
    return {
      points: [
        { x: 0, y: -20 },
        { x: 100, y: -20 },
        { x: 100, y: 20 },
        { x: 0, y: 20 },
      ],
      closed: true,
    };
  }

  it('round-trips a dense outline through persistence (AC4)', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: { name: 'star.svg', outline: makeOutline(), assetId: '7' },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape?.outline).toBeDefined();
    expect(p.uploadedShape?.outline?.points).toHaveLength(4);
    expect(p.uploadedShape?.outline?.closed).toBe(true);
    expect(p.uploadedShape?.assetId).toBe('7');
  });

  it('accepts an uploaded shape with only outline (no legacy knots)', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: { name: 'heart.png', outline: makeOutline() },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape?.outline).toBeDefined();
    expect(p.uploadedShape?.knots).toBeUndefined();
  });

  it('drops a degenerate outline (<3 points) and rejects the shape if no knots remain', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: { name: 'bad.svg', outline: { points: [{ x: 0, y: 0 }], closed: true } },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape).toBeNull();
  });

  it('drops the closing duplicate point from the outline (SVG Z re-pushes start)', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: {
            name: 'heart.svg',
            outline: {
              points: [
                { x: 0, y: 0 },
                { x: 100, y: 0 },
                { x: 100, y: 100 },
                { x: 0, y: 0 },
              ],
              closed: true,
            },
          },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape?.outline?.points).toHaveLength(3);
    expect(p.uploadedShape?.outline?.points[2]).toEqual({ x: 100, y: 100 });
  });

  it('round-trips on-demand Bezier edit knots (AC12, transform mode persistence)', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: {
            name: 'heart.png',
            outline: makeOutline(),
            editKnots: [
              {
                anchorA: { x: 0, y: -20 },
                anchorB: { x: 100, y: -20 },
                point: { x: 50, y: -20 },
                handleIn: { x: 33.3, y: -20 },
                handleOut: { x: 66.7, y: -20 },
              },
            ],
          },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape?.editKnots).toHaveLength(1);
    expect(p.uploadedShape?.editKnots?.[0]?.point).toEqual({ x: 50, y: -20 });
    expect(p.uploadedShape?.editKnots?.[0]?.handleOut).toEqual({ x: 66.7, y: -20 });
  });

  it('drops malformed edit knots during hydration (defensive)', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({
        type: 'wrap',
        payload: {
          preset: 'bow-tie',
          curve: 100,
          uploadedShape: {
            name: 'heart.png',
            outline: makeOutline(),
            editKnots: [
              { anchorA: { x: 0, y: 0 }, point: { x: 50, y: 0 } },
              {
                anchorA: { x: 0, y: -20 },
                anchorB: { x: 100, y: -20 },
                point: { x: 50, y: -20 },
                handleIn: { x: 33, y: -20 },
                handleOut: { x: 67, y: -20 },
              },
            ],
          },
        },
      }),
    );
    const p = layer.warp.payload as ArtworkTextWrapWarpPayload;
    expect(p.uploadedShape?.editKnots).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeKnots() {
  const k = [];
  for (let i = 0; i < 6; i++) {
    k.push({ point: { x: i * 10, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } });
  }
  return k;
}
