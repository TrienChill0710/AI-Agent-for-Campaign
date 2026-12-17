import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

const cancelTextPlacement = vi.fn();
const beginTextPlacement = vi.fn();

vi.mock('@/components/artwork/editor/layers/text/artworkTextWarpHelpers', () => ({
  clampTextBoxToBoard: (x: number, y: number) => ({ x, y }),
}));

const { useArtworkTextInsertion } = await import('@/hooks/artwork/editor/useArtworkTextInsertion');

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
const boardLayers = (layoutId: string) => {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  return (item?.layers ?? []) as Array<{
    id: string;
    warp: ArtworkTextWarp;
    xCoordinate: number;
    yCoordinate: number;
    width: number;
    height: number;
    font: { size: number };
    layout: { mode: string };
  }>;
};

const resolveBoard = () => store().layoutItems[0] ?? null;

const viewportSize = { width: 800, height: 600 };

beforeEach(() => {
  cancelTextPlacement.mockClear();
  beginTextPlacement.mockClear();
  seed([layout({ id: 'layout-1', name: 'Layout #1' })]);
  act(() => store().setCamera({ x: 0, y: 0, zoom: 1 }));
});

describe('useArtworkTextInsertion — addPlainText', () => {
  it('sizes the box from the viewport and scales the font with it', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addPlainText());

    const layer = boardLayers('layout-1')[0];
    expect(layer.warp.type).toBe('none');
    // 25% of the 600px short side clamps to the 160px floor at zoom 1; the legacy
    // 143×12 / 12px default scales proportionally with that width.
    expect(layer.width).toBe(160);
    expect(layer.height).toBe(13); // round(160 * 12 / 143)
    expect(layer.font.size).toBe(13); // round(160 * 12 / 143)
    expect(layer.layout.mode).toBe('scale-text');
  });

  it('grows the font when the camera is zoomed out so the text stays legible on screen', () => {
    act(() => store().setCamera({ x: 0, y: 0, zoom: 0.5 }));
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addPlainText());

    const layer = boardLayers('layout-1')[0];
    expect(layer.width).toBe(320); // 160 / 0.5
    expect(layer.font.size).toBe(27); // round(320 * 12 / 143)
  });
});

describe('useArtworkTextInsertion — addWrapText (US-07D AC1, EC-05)', () => {
  it('creates a wrap layer with default payload (Bow Tie, Curve 100)', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addWrapText());

    const layer = boardLayers('layout-1')[0];
    expect(layer.warp.type).toBe('wrap');
    const payload = layer.warp.payload as { preset: string; curve: number; uploadedShape: null };
    expect(payload.preset).toBe('bow-tie');
    expect(payload.curve).toBe(100);
    expect(payload.uploadedShape).toBeNull();
  });

  it('applies extras: viewport-sized box (160×53) with proportional font', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addWrapText());

    const layer = boardLayers('layout-1')[0];
    // Box comes from the shared viewport-target system (25% of the 600px short
    // side, clamped to the 160px floor) at the wrap preset's 3:1 aspect (360/120).
    expect(layer.font.size).toBe(13);
    expect(layer.layout.mode).toBe('fit-width-box');
    expect(layer.width).toBe(160);
    expect(layer.height).toBe(53);
  });

  it('spawns at center-closest of the target layout', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addWrapText());

    const layer = boardLayers('layout-1')[0];
    // 500/2 - 160/2 = 170;  500/2 - 53.33/2 ≈ 223.
    expect(layer.xCoordinate).toBe(170);
    expect(layer.yCoordinate).toBe(223);
  });

  it('cascades spawn offset for successive wrap layers (EC-05: +10/+10)', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );

    act(() => result.current.addWrapText());
    const first = boardLayers('layout-1')[0];
    const firstX = first.xCoordinate;
    const firstY = first.yCoordinate;

    act(() => result.current.addWrapText());
    const second = boardLayers('layout-1')[1];
    expect(second.xCoordinate).toBeCloseTo(firstX + 10, 6);
    expect(second.yCoordinate).toBeCloseTo(firstY + 10, 6);

    act(() => result.current.addWrapText());
    const third = boardLayers('layout-1')[2];
    expect(third.xCoordinate).toBeCloseTo(firstX + 20, 6);
    expect(third.yCoordinate).toBeCloseTo(firstY + 20, 6);
  });

  it('selects the newly created wrap layer', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addWrapText());

    const layer = boardLayers('layout-1')[0];
    expect(store().selectedLayers.map((s) => s.id)).toContain(layer.id);
  });

  it('exposes addWrapText alongside the other text types', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    expect(typeof result.current.addWrapText).toBe('function');
    expect(typeof result.current.addWaveText).toBe('function');
    expect(typeof result.current.addDistortText).toBe('function');
    expect(typeof result.current.addPlainText).toBe('function');
  });

  it('inserts every warp type in fit-width mode so glyphs size from font.size', () => {
    // Warped text lays out with no box width, so `scale-text` would size the glyphs from
    // maxSize and silently ignore font.size (and the size a circle/mesh resize writes).
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addCircleText());
    act(() => result.current.addDistortText());
    act(() => result.current.addWaveText());
    act(() => result.current.addWrapText());

    const warped = boardLayers('layout-1').filter((l) => l.warp.type !== 'none');
    expect(warped).toHaveLength(4);
    for (const layer of warped) {
      expect(layer.layout.mode).toBe('fit-width-box');
    }
  });

  it('does not count other warp types when calculating wrap spawn offset', () => {
    // Add a distort layer first — should NOT affect wrap's spawn offset.
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addDistortText());
    act(() => result.current.addWrapText());

    // First wrap layer should be at center (offset 0, not offset 10).
    const wrapLayer = boardLayers('layout-1').find((l) => l.warp.type === 'wrap');
    if (!wrapLayer) throw new Error('wrap layer not created');
    expect(wrapLayer.xCoordinate).toBe(170); // center, no offset
  });
});

describe('useArtworkTextInsertion — addCircleText', () => {
  it('sizes the circle to the layout and seats the text outside it', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );
    act(() => result.current.addCircleText());

    const layer = boardLayers('layout-1')[0];
    expect(layer.warp.type).toBe('circle');
    const payload = layer.warp.payload as {
      radius: number;
      verticalAlign: string;
      arcAlign: string;
    };
    expect(payload.radius).toBe(170);
    expect(payload.verticalAlign).toBe('top');
    expect(payload.arcAlign).toBe('center');
    expect(layer.width).toBe(340);
    expect(layer.height).toBe(340);
    expect(layer.xCoordinate).toBe(80);
    expect(layer.yCoordinate).toBe(80);
    expect(layer.font.size).toBe(24);
    expect(layer.layout.mode).toBe('fit-width-box');
  });

  it('keeps the circle size tied to the layout whatever the viewport', () => {
    const { result } = renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize: { width: 1600, height: 1200 },
      }),
    );
    act(() => result.current.addCircleText());
    const layer = boardLayers('layout-1')[0];
    expect(layer.width).toBe(340);
    expect(layer.font.size).toBe(24);
  });
});

describe('useArtworkTextInsertion — addWavePresetText before the default text is measured', () => {
  const render = () =>
    renderHook(() =>
      useArtworkTextInsertion({
        resolveInsertTargetBoard: resolveBoard,
        cancelTextPlacement,
        beginTextPlacement,
        viewportSize,
      }),
    );

  it('still inserts an upright preset once the measure settles', async () => {
    const { result } = render();
    act(() => result.current.addWavePresetText('angle'));

    // The real font measure is slow when the whole suite runs in parallel.
    await vi.waitFor(() => expect(boardLayers('layout-1')).toHaveLength(1), { timeout: 10_000 });
    expect(boardLayers('layout-1')[0].warp.type).toBe('wave');
  });
});
