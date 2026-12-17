import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import type {
  ArtworkTextWarp,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  fitWrapHeightScale,
  isWrapDefault,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';

// We test the preset selection + reset LOGIC that WrapEffectSection uses, by
// simulating the exact store mutations the component performs. The component
// itself is thin UI (buttons → selectPreset/handleReset), so testing the logic
// through the store covers the testable behavior.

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

/** Simulate WrapEffectSection.selectPreset logic exactly (fit → mesh == box). */
function selectPreset(
  layoutId: string,
  layerId: string,
  payload: ArtworkTextWrapWarpPayload,
  preset: ArtworkTextWrapWarpPayload['preset'],
) {
  if (preset === payload.preset && !payload.customKnots) return;
  const layer = textLayer(layoutId, layerId);
  const prev =
    layer.warp.type === 'wrap'
      ? (layer.warp.payload as ArtworkTextWrapWarpPayload)
      : createDefaultWrapWarpPayload();
  const edits: Array<{ layoutId: string; layerId: string; warp: ArtworkTextWarp }> = [];
  if (preset === 'custom') {
    // Carve-out: fit SHAPE to box (heightScale dropped), keep upload.
    edits.push({
      layoutId,
      layerId,
      warp: {
        type: 'wrap',
        payload: {
          ...prev,
          preset: 'custom',
          curve: payload.curve,
          mode: 'normal',
          customKnots: undefined,
          uploadedShape: payload.uploadedShape,
          heightScale: undefined,
        },
      },
    });
  } else {
    const next: ArtworkTextWrapWarpPayload = {
      ...prev,
      preset,
      curve: payload.curve,
      mode: 'normal',
      customKnots: undefined,
    };
    const heightScale = fitWrapHeightScale(next, layer.width, layer.height, layer.font.size);
    edits.push({ layoutId, layerId, warp: { type: 'wrap', payload: { ...next, heightScale } } });
  }
  store().batchUpdateTextLayers(edits);
  store().commitCanvas();
}

/** Simulate WrapEffectSection.handleReset logic exactly (fit → mesh == box). */
function handleReset(layoutId: string, layerId: string) {
  const layer = textLayer(layoutId, layerId);
  const next = createDefaultWrapWarpPayload();
  const heightScale = fitWrapHeightScale(next, layer.width, layer.height, layer.font.size);
  store().batchUpdateTextLayers([
    { layoutId, layerId, warp: { type: 'wrap', payload: { ...next, heightScale } } },
  ]);
  store().commitCanvas();
}

function createWrapLayer(): string {
  const id = store().addTextLayer('layout-1', 50, 50, {
    warp: { type: 'wrap', payload: createDefaultWrapWarpPayload() },
  });
  if (!id) throw new Error('failed to create wrap layer');
  return id;
}

describe('WrapEffectSection logic — selectPreset (US-07D AC3, EC-21, EC-25)', () => {
  it('changes the preset and preserves uploadedShape if present', () => {
    const layerId = createWrapLayer();
    // Seed with an uploaded shape and custom preset.
    const knots = Array.from({ length: 6 }, (_, i) => ({
      point: { x: i * 10, y: 0 },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    })) as never;
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: {
        preset: 'custom',
        curve: 100,
        mode: 'normal',
        uploadedShape: { name: 'star.png', knots, fileUrl: 'https://cdn/star.png' },
      },
    });
    store().commitCanvas();

    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    selectPreset('layout-1', layerId, payload, 'arch');

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.preset).toBe('arch');
    expect(next.mode).toBe('normal');
    expect(next.uploadedShape).not.toBeNull();
    expect(next.uploadedShape?.name).toBe('star.png');
  });

  it('is a no-op when selecting the same preset with no custom edits', () => {
    const layerId = createWrapLayer();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    const before = firstLayerWarp('layout-1');

    selectPreset('layout-1', layerId, payload, 'bow-tie');

    const after = firstLayerWarp('layout-1');
    // No-op → same reference (store didn't change).
    expect(after).toBe(before);
  });

  it('exits Edit Mode by forcing mode to normal (EC-25)', () => {
    const layerId = createWrapLayer();
    // Enter Edit Mode.
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: { mode: 'transform', preset: 'bow-tie', curve: 100, uploadedShape: null },
    });
    store().commitCanvas();

    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    selectPreset('layout-1', layerId, payload, 'bubble');

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.mode).toBe('normal');
    expect(next.preset).toBe('bubble');
  });

  it('changes preset from transform mode in one click and clears customKnots', () => {
    const layerId = createWrapLayer();
    // Enter transform mode with custom edits.
    const customKnots = Array.from({ length: 6 }, (_, i) => ({
      point: { x: i * 10, y: 0 },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    })) as never;
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: {
        mode: 'transform',
        preset: 'bow-tie',
        curve: 100,
        customKnots,
        uploadedShape: null,
      },
    });
    store().commitCanvas();

    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    selectPreset('layout-1', layerId, payload, 'arch');

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.mode).toBe('normal');
    expect(next.preset).toBe('arch');
    expect(next.customKnots).toBeUndefined();
  });

  it('overwrites custom Bezier edits (EC-25: customization bị ghi đè)', () => {
    const layerId = createWrapLayer();
    // Simulate custom Bezier edits by setting customKnots.
    const knots = Array.from({ length: 6 }, (_, i) => ({
      point: { x: i * 10, y: 0 },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    })) as never;
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: {
        mode: 'normal',
        preset: 'bow-tie',
        curve: 100,
        customKnots: knots,
        uploadedShape: null,
      },
    });
    store().commitCanvas();

    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    selectPreset('layout-1', layerId, payload, 'arch');

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.preset).toBe('arch');
    expect(next.customKnots).toBeUndefined(); // overwritten
  });
});

describe('WrapEffectSection logic — handleReset (US-07D AC6, EC-27)', () => {
  it('resets to Bow Tie + Curve 100 + normal mode + no upload', () => {
    const layerId = createWrapLayer();
    // Mess it up.
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: { mode: 'transform', preset: 'bubble', curve: 50, uploadedShape: null },
    });
    store().commitCanvas();

    handleReset('layout-1', layerId);

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.preset).toBe('bow-tie');
    expect(next.curve).toBe(100);
    expect(next.mode).toBe('normal');
    expect(next.uploadedShape).toBeNull();
    expect(next.customKnots).toBeUndefined();
  });

  it('makes Reset button disabled at default (EC-27)', () => {
    const _layerId = createWrapLayer();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(isWrapDefault(payload)).toBe(true); // Reset disabled
  });

  it('makes Reset button active after any effect change (EC-27)', () => {
    const layerId = createWrapLayer();
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: { mode: 'normal', preset: 'arch', curve: 100, uploadedShape: null },
    });
    store().commitCanvas();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(isWrapDefault(payload)).toBe(false); // Reset active
  });

  it('makes Reset disabled again after reset', () => {
    const layerId = createWrapLayer();
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: { mode: 'normal', preset: 'bubble', curve: 50, uploadedShape: null },
    });
    store().commitCanvas();

    handleReset('layout-1', layerId);

    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(isWrapDefault(payload)).toBe(true); // back to disabled
  });

  it('undo reverts a preset change (EC-26)', () => {
    const layerId = createWrapLayer();
    store().commitCanvas(); // baseline = bow-tie

    selectPreset(
      'layout-1',
      layerId,
      firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload,
      'bubble',
    );

    store().undo();
    const payload = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(payload.preset).toBe('bow-tie');
  });
});

describe('WrapEffectSection logic — unlink uploaded shape (US-07D AC4, EC-20)', () => {
  /** Simulate the deleteShape store mutation the hook performs. */
  function unlinkUploadedShape(layoutId: string, layerId: string) {
    const payload = firstLayerWarp(layoutId).payload as ArtworkTextWrapWarpPayload;
    store().updateTextWarp(layoutId, layerId, {
      type: 'wrap',
      payload: {
        preset: payload.preset,
        curve: payload.curve,
        mode: 'normal',
        customKnots: undefined,
        uploadedShape: null,
      },
    });
    store().commitCanvas();
  }

  it('clears uploadedShape and reverts to normal mode (AC4/EC-20)', () => {
    const layerId = createWrapLayer();
    const knots = Array.from({ length: 6 }, (_, i) => ({
      point: { x: i * 10, y: 0 },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    })) as never;
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: {
        preset: 'bow-tie',
        curve: 100,
        mode: 'transform',
        uploadedShape: { name: 'star.png', knots, fileUrl: 'https://cdn/star.png' },
      },
    });
    store().commitCanvas();

    unlinkUploadedShape('layout-1', layerId);

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.uploadedShape).toBeNull();
    expect(next.mode).toBe('normal');
    expect(next.customKnots).toBeUndefined();
  });

  it('undo reverts an unlink (keeps uploadedShape)', () => {
    const layerId = createWrapLayer();
    const knots = Array.from({ length: 6 }, (_, i) => ({
      point: { x: i * 10, y: 0 },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    })) as never;
    store().updateTextWarp('layout-1', layerId, {
      type: 'wrap',
      payload: {
        preset: 'bow-tie',
        curve: 100,
        mode: 'transform',
        uploadedShape: { name: 'star.png', knots, assetId: '7', fileUrl: 'https://cdn/star.png' },
      },
    });
    store().commitCanvas();

    unlinkUploadedShape('layout-1', layerId);
    store().undo();

    const next = firstLayerWarp('layout-1').payload as ArtworkTextWrapWarpPayload;
    expect(next.uploadedShape).not.toBeNull();
    expect(next.uploadedShape?.fileUrl).toBe('https://cdn/star.png');
  });
});
