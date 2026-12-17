import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import {
  ARCH_DEFAULT_AMOUNT,
  applyArch,
  commitArchAmount,
  confirmTransform,
  enterEditTransform,
  resetTransform,
  setArchAmount,
} from '@/hooks/artwork/editor/warpText/archTransform';
import { resolveWaveDisplayKnots } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextDistortWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { textBaseGeometryCache } from '@/lib/artwork/textMeasurements';

// An unwarped single line: 300 wide, its ink 290 × 36.
const baseGeometry = (): TextGeometry =>
  ({
    glyphs: [
      {
        path: [
          { type: 'M', x: 5, y: -18 },
          { type: 'L', x: 295, y: 18 },
        ],
      },
    ],
    lineRanges: [{ width: 300 }],
  }) as unknown as TextGeometry;

const store = () => useArtworkEditorStore.getState();
const board: ArtworkLayoutItem = {
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 600,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [],
};

const text = () => (store().layoutItems[0].layers ?? [])[0] as ArtworkTextLayer;
const target = () => ({ layoutId: 'board-1', layer: text() });
const wave = () => text().warp.payload as ArtworkTextWaveWarpPayload;

beforeEach(() => {
  store().hydrate({ layoutItems: [board], activeLayoutId: 'board-1', selectedLayoutIds: [] });
  act(() => {
    store().addTextLayer('board-1', 10, 10);
    store().commitCanvas();
  });
});

describe('archTransform', () => {
  it('applies Arch at the default amount and opens curve editing', () => {
    act(() => applyArch(target()));

    expect(text().warp.type).toBe('wave');
    expect(wave()).toMatchObject({ preset: 'arch', curve: ARCH_DEFAULT_AMOUNT, mode: 'transform' });
  });

  it('records one undo step for a whole amount drag', () => {
    act(() => applyArch(target()));
    act(() => {
      for (const amount of [60, 50, 40]) setArchAmount(target(), amount, { commit: false });
      commitArchAmount();
    });

    expect(wave().curve).toBe(40);
    act(() => store().undo());
    expect(wave().curve).toBe(ARCH_DEFAULT_AMOUNT);
  });

  it('keeps a paused amount drag out of the auto-commit', async () => {
    act(() => applyArch(target()));
    act(() => setArchAmount(target(), 60, { commit: false }));
    await new Promise((resolve) => setTimeout(resolve, 150));
    act(() => {
      setArchAmount(target(), 70, { commit: false });
      commitArchAmount();
    });

    act(() => store().undo());
    expect(wave().curve).toBe(ARCH_DEFAULT_AMOUNT);
  });

  it('keeps a custom shape when the amount changes', () => {
    act(() => applyArch(target()));
    act(() =>
      store().updateTextWarp('board-1', text().id, {
        type: 'wave',
        payload: { ...wave(), customKnots: [] },
      }),
    );

    act(() => setArchAmount(target(), 30, { commit: true }));

    expect(wave().customKnots).toEqual([]);
    expect(wave().curve).toBe(30);
  });

  it('confirms and re-enters curve editing', () => {
    act(() => applyArch(target()));

    act(() => confirmTransform(target()));
    expect(wave().mode).toBe('normal');

    act(() => enterEditTransform(target()));
    expect(wave().mode).toBe('transform');
  });

  it('resets to the default Arch in one undo step', () => {
    act(() => applyArch(target()));
    act(() => setArchAmount(target(), -40, { commit: true }));

    act(() => resetTransform(target()));
    expect(wave()).toMatchObject({ preset: 'arch', curve: ARCH_DEFAULT_AMOUNT });
    expect(wave().customKnots).toBeUndefined();

    act(() => store().undo());
    expect(wave().curve).toBe(-40);
  });

  it('resets an edited Angle about the centre of its line, like Kittl', () => {
    const point = (x: number, y: number) => ({
      point: { x, y },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    });
    act(() => {
      store().updateTextWarp('board-1', text().id, {
        type: 'wave',
        payload: {
          preset: 'angle',
          curve: 100,
          mode: 'transform',
          heightScale: 1,
          customKnots: [point(60, 40), point(260, -20)],
        },
      });
      store().commitCanvas();
    });
    const before = { x: text().xCoordinate, y: text().yCoordinate };

    act(() => resetTransform(target()));

    const knots = resolveWaveDisplayKnots(wave(), text().width, text().font.size);
    const centre = {
      x: text().xCoordinate + (knots[0].point.x + knots[1].point.x) / 2,
      y: text().yCoordinate + (knots[0].point.y + knots[1].point.y) / 2,
    };
    expect(wave().customKnots).toBeUndefined();
    expect(centre.x).toBeCloseTo(before.x + 160);
    expect(centre.y).toBeCloseTo(before.y + 10);

    act(() => store().undo());
    expect(text().xCoordinate).toBe(before.x);
  });

  it('resets an edited Arch to a path as wide as its text, centred where it was', () => {
    act(() => applyArch(target()));
    const narrowed = 120;
    act(() => {
      store().updateTextBounds('board-1', text().id, { width: narrowed });
      store().commitCanvas();
    });
    textBaseGeometryCache.set(text().id, baseGeometry());
    const before = text().xCoordinate + narrowed / 2;

    act(() => resetTransform(target()));

    expect(text().width).toBe(300);
    expect(text().xCoordinate + text().width / 2).toBeCloseTo(before);
    textBaseGeometryCache.clear();
  });

  it('resets a stretched Distort to its text ink size, centred where it was', () => {
    const stretched = defaultDistortPoints(400, 120);
    act(() => {
      store().updateTextBounds('board-1', text().id, { width: 400, height: 120 });
      store().updateTextWarp('board-1', text().id, {
        type: 'distort',
        payload: { ...stretched, topLeft: { x: -40, y: -100 }, mode: 'transform' },
      });
      store().commitCanvas();
    });
    textBaseGeometryCache.set(text().id, baseGeometry());
    const distort = () => text().warp.payload as ArtworkTextDistortWarpPayload;
    const centre = () => ({
      x: text().xCoordinate + (distort().topLeft.x + distort().topRight.x) / 2,
      y: text().yCoordinate + (distort().topLeft.y + distort().bottomLeft.y) / 2,
    });
    const before = { x: text().xCoordinate + 180, y: text().yCoordinate - 20 };

    act(() => resetTransform(target()));

    expect({ width: text().width, height: text().height }).toEqual({ width: 290, height: 36 });
    expect(distort()).toMatchObject({ ...defaultDistortPoints(290, 36), mode: 'transform' });
    expect(centre().x).toBeCloseTo(before.x);
    expect(centre().y).toBeCloseTo(before.y);
    textBaseGeometryCache.clear();
  });
});
