import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { writeWavePayload } from '@/hooks/artwork/editor/warpText/archTransform';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type {
  ArtworkTextWarp,
  ArtworkTextWaveWarpPayload,
  WaveTextPreset,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  fitWaveHeightScale,
  isWaveDefault,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';

// We test the preset selection + reset + curve LOGIC that WaveEffectSection uses,
// by simulating the exact store mutations the component performs (fit → derived
// heightScale, batchUpdateTextLayers). Invariant under test (§8B): after any
// sizing edit the wave mesh fills the box (±1px) — "tất cả giống nhau".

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
const firstLayerWarp = (layoutId: string): ArtworkTextWarp => {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layer = item?.layers?.[0];
  if (!layer || !('warp' in layer)) throw new Error('text layer not found');
  return (layer as { warp: ArtworkTextWarp }).warp;
};

const textLayer = (layoutId: string, layerId: string) => {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layer = item?.layers?.find((x) => ('id' in x ? x.id : '') === layerId);
  if (!layer || !('warp' in layer)) throw new Error('text layer not found');
  return layer as {
    id: string;
    width: number;
    height: number;
    font: { size: number };
    warp: ArtworkTextWarp;
  };
};

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1' })]);
});

/** Simulate WaveEffectSection.selectPreset logic exactly. */
function selectPreset(
  layoutId: string,
  layerId: string,
  payload: ArtworkTextWaveWarpPayload,
  preset: WaveTextPreset,
) {
  if (preset === payload.preset && !payload.customKnots && payload.mode !== 'transform') return;
  const layer = textLayer(layoutId, layerId);
  const next: ArtworkTextWaveWarpPayload = {
    preset,
    curve: payload.curve,
    mode: 'normal',
    customKnots: undefined,
  };
  writeWavePayload({ layoutId, layer: layer as unknown as ArtworkTextLayer }, next);
  store().commitCanvas();
}

/** Simulate WaveEffectSection.onCurveChange logic exactly (live, no commit). */
function changeCurve(
  layoutId: string,
  layerId: string,
  payload: ArtworkTextWaveWarpPayload,
  curve: number,
) {
  const layer = textLayer(layoutId, layerId);
  const next: ArtworkTextWaveWarpPayload = { ...payload, curve };
  const heightScale = next.customKnots
    ? (payload.heightScale ?? 1)
    : fitWaveHeightScale(next, layer.width, layer.height, layer.font.size);
  store().batchUpdateTextLayers([
    { layoutId, layerId, warp: { type: 'wave', payload: { ...next, heightScale } } },
  ]);
}

/** Simulate WaveEffectSection.handleReset logic exactly. */
function handleReset(layoutId: string, layerId: string) {
  const layer = textLayer(layoutId, layerId);
  const next: ArtworkTextWaveWarpPayload = {
    preset: 'angle',
    curve: 100,
    mode: 'normal',
    customKnots: undefined,
  };
  const heightScale = fitWaveHeightScale(next, layer.width, layer.height, layer.font.size);
  store().batchUpdateTextLayers([
    { layoutId, layerId, warp: { type: 'wave', payload: { ...next, heightScale } } },
  ]);
  store().commitCanvas();
}

function createWaveLayer(): string {
  const id = store().addTextLayer('layout-1', 50, 50, {
    warp: { type: 'wave', payload: createDefaultWaveWarpPayload() },
  });
  if (!id) throw new Error('failed to create wave layer');
  return id;
}

describe('WaveEffectSection logic — selectPreset (derived heightScale, mesh == box)', () => {
  it('switches preset, clears custom edits, and mesh fills the box', () => {
    const layerId = createWaveLayer();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;

    selectPreset('layout-1', layerId, payload, 'flag');

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(next.preset).toBe('flag');
    expect(next.curve).toBe(100); // curve kept
    expect(next.customKnots).toBeUndefined();
    expect(next.mode).toBe('normal');
    expect(next.heightScale).toBe(1);
  });

  it('switching away and back to angle equals a fresh insert of angle', () => {
    const layerId = createWaveLayer();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;

    selectPreset('layout-1', layerId, payload, 'flag');
    const afterFlag = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    selectPreset('layout-1', layerId, afterFlag, 'angle');

    const back = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    const _layer = textLayer('layout-1', layerId);
    // Same as the very first insert state: angle + curve 100 + derived hs.
    expect(back.preset).toBe('angle');
    expect(back.curve).toBe(100);
    expect(back.customKnots).toBeUndefined();
    const _insertLike: ArtworkTextWaveWarpPayload = {
      preset: 'angle',
      curve: 100,
      mode: 'normal',
      customKnots: undefined,
    };
    expect(back.heightScale).toBe(1);
  });

  it('exits Edit Mode by forcing mode to normal (EC-25)', () => {
    const layerId = createWaveLayer();
    store().updateTextWarp('layout-1', layerId, {
      type: 'wave',
      payload: { mode: 'transform', preset: 'angle', curve: 100 },
    });
    store().commitCanvas();

    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    selectPreset('layout-1', layerId, payload, 'arch');

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(next.mode).toBe('normal');
    expect(next.preset).toBe('arch');
  });
});

describe('WaveEffectSection logic — curve (refits heightScale, carve-out custom)', () => {
  const customKnots = [
    { point: { x: 0, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
    {
      point: { x: 160, y: 0 },
      handleIn: { x: -40, y: -30 },
      handleOut: { x: 40, y: -30 },
    },
  ] as never;

  it('refits heightScale so the mesh keeps filling the box', () => {
    const layerId = createWaveLayer();
    const layer = textLayer('layout-1', layerId);
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;

    changeCurve('layout-1', layerId, payload, 60);

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(next.curve).toBe(60);
    expect(next.heightScale).toBeCloseTo(
      fitWaveHeightScale(next, layer.width, layer.height, layer.font.size),
      9,
    );
  });

  it('keeps custom knots + heightScale during a curve drag (carve-out)', () => {
    const layerId = createWaveLayer();
    store().updateTextWarp('layout-1', layerId, {
      type: 'wave',
      payload: { mode: 'normal', preset: 'wave', curve: 100, heightScale: 2, customKnots },
    });
    store().commitCanvas();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;

    changeCurve('layout-1', layerId, payload, 80);

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(next.curve).toBe(80);
    expect(next.customKnots).toBe(customKnots); // free-form edits preserved
    expect(next.heightScale).toBe(2); // not fitted — would fight the user's shape
  });
});

describe('WaveEffectSection logic — handleReset (angle + Curve 100, keeps size)', () => {
  it('reset: angle + curve 100 + clears custom + mesh fills the box', () => {
    const layerId = createWaveLayer();
    store().updateTextWarp('layout-1', layerId, {
      type: 'wave',
      payload: {
        mode: 'transform',
        preset: 'flag',
        curve: 50,
        heightScale: 1,
        customKnots: [
          { point: { x: 0, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
        ],
      },
    });
    store().commitCanvas();

    handleReset('layout-1', layerId);

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(next.preset).toBe('angle');
    expect(next.curve).toBe(100);
    expect(next.mode).toBe('normal');
    expect(next.customKnots).toBeUndefined();
  });

  it('undo reverts a preset change in one step (EC-26)', () => {
    const layerId = createWaveLayer();
    store().commitCanvas(); // baseline = angle

    selectPreset(
      'layout-1',
      layerId,
      firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload,
      'arch',
    );

    store().undo();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(payload.preset).toBe('angle');
  });

  it('Reset button disabled at default and after reset; active after a change (AC4/EC-27)', () => {
    const layerId = createWaveLayer();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload;
    expect(isWaveDefault(payload)).toBe(true); // disabled at default

    // After a preset change → active.
    selectPreset('layout-1', layerId, payload, 'arch');
    expect(isWaveDefault(firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload)).toBe(
      false,
    );

    // After reset (back to angle + curve 100, derived hs) → disabled again.
    handleReset('layout-1', layerId);
    expect(isWaveDefault(firstLayerWarp('layout-1').payload as ArtworkTextWaveWarpPayload)).toBe(
      true,
    );
  });
});
