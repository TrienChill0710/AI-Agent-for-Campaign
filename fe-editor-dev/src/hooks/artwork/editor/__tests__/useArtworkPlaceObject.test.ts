import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CanvasDropTarget } from '@/hooks/artwork/editor/useCanvasDragPlacement';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';

const mocks = vi.hoisted(() => ({
  placeRemote: vi.fn(),
  placeObjectLayers: vi.fn(),
  toastDanger: vi.fn(),
  layoutItems: [] as Array<{ id: string; layers?: unknown[] }>,
  onDrop: undefined as undefined | ((object: unknown, target: unknown) => void),
  onItemPress: undefined as undefined | ((object: unknown) => void),
  onActivate: undefined as undefined | ((object: unknown) => void),
}));

vi.mock('@/stores/artwork/boardFocus', () => ({
  focusBoardIntoView: () => ({
    camera: { x: 0, y: 0, zoom: 0.5 },
    visibleRect: { x: 0, y: 0, width: 400, height: 300 },
  }),
}));

vi.mock('@/lib/artwork/artworkObjectApi', () => ({ placeArtworkObjectRemote: mocks.placeRemote }));
vi.mock('@/hooks/artwork/editor/useArtworkRouteId', () => ({ useArtworkRouteId: () => 12 }));
vi.mock('@/hooks/artwork/useArtworkObjectLibrary', () => ({
  useInvalidateArtworkObjects: () => async () => {},
}));
vi.mock('@makeit-pod/core/artwork/serialization/artworkSerialization', () => ({
  parseServerLayoutId: (id: string) => (/^\d+$/.test(id) ? Number(id) : undefined),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorActions: () => ({ placeObjectLayers: mocks.placeObjectLayers }),
  useArtworkEditorStore: {
    getState: () => ({ layoutItems: mocks.layoutItems, commitCanvas: vi.fn() }),
  },
}));
vi.mock('@/hooks/artwork/editor/useCanvasDragPlacement', () => ({
  useCanvasDragPlacement: (options: {
    onDrop: typeof mocks.onDrop;
    onItemPress: typeof mocks.onItemPress;
    onActivate: typeof mocks.onActivate;
  }) => {
    mocks.onDrop = options.onDrop;
    mocks.onItemPress = options.onItemPress;
    mocks.onActivate = options.onActivate;
    return { dragStore: {}, handlePointerDown: vi.fn() };
  },
}));
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: mocks.toastDanger, success: vi.fn(), warn: vi.fn() },
}));

import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useArtworkPlaceObject } from '@/hooks/artwork/editor/useArtworkPlaceObject';

const object = { id: 'object-7', serverId: 7 } as ArtworkObjectItem;
const dropOn = (boardId: string) =>
  ({ boardId, localX: 100, localY: 80 }) as unknown as CanvasDropTarget;
const placed = { layers: [{ id: 'l1' }], width: 40, height: 20 };

function renderPlace() {
  renderHook(() =>
    useArtworkPlaceObject({
      viewportRef: { current: null },
      safeLayoutItems: [],
      resolveInsertTargetBoard: () => ({ id: '5' }) as never,
    }),
  );
  if (!mocks.onDrop) throw new Error('onDrop was not wired');
  return mocks.onDrop;
}

beforeEach(() => {
  mocks.placeRemote.mockReset();
  mocks.placeObjectLayers.mockReset();
  mocks.toastDanger.mockReset();
  mocks.layoutItems = [{ id: '5' }];
  mocks.onDrop = undefined;
  mocks.onItemPress = undefined;
  mocks.onActivate = undefined;
});

function renderClickInsert() {
  renderHook(() =>
    useArtworkPlaceObject({
      viewportRef: {
        current: { getBoundingClientRect: () => ({ width: 800, height: 600 }) } as HTMLElement,
      },
      safeLayoutItems: [],
      resolveInsertTargetBoard: () => ({ id: '5', width: 1000, height: 1000 }) as never,
    }),
  );
  if (!mocks.onActivate) throw new Error('onActivate was not wired');
  return mocks.onActivate;
}

describe('useArtworkPlaceObject', () => {
  it('centers the placed layers on the drop point of a saved board', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    const drop = renderPlace();

    await act(async () => drop(object, dropOn('5')));

    expect(mocks.placeRemote).toHaveBeenCalledWith({ objectId: 7, artworkId: 12, layoutId: 5 });
    expect(mocks.placeObjectLayers).toHaveBeenCalledWith('5', placed.layers, 80, 70, 40, 20, 0, 7);
  });

  it('places once when a second drop arrives while the first request is pending', async () => {
    let resolve: (value: typeof placed) => void = () => {};
    mocks.placeRemote.mockReturnValue(new Promise((r) => (resolve = r)));
    const drop = renderPlace();

    await act(async () => {
      drop(object, dropOn('5'));
      drop(object, dropOn('5'));
      resolve(placed);
    });

    expect(mocks.placeRemote).toHaveBeenCalledTimes(1);
    expect(mocks.placeObjectLayers).toHaveBeenCalledTimes(1);
  });

  it('falls back to a saved layout when the target board is not saved yet', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    const drop = renderPlace();

    await act(async () => drop(object, dropOn('layout-temp')));

    expect(mocks.placeRemote).toHaveBeenCalledWith(expect.objectContaining({ layoutId: 5 }));
    expect(mocks.placeObjectLayers).toHaveBeenCalledWith(
      'layout-temp',
      placed.layers,
      80,
      70,
      40,
      20,
      0,
      7,
    );
  });

  it('asks to save first when the artwork has no saved layout', async () => {
    mocks.layoutItems = [{ id: 'layout-temp' }];
    const drop = renderPlace();

    await act(async () => drop(object, dropOn('layout-temp')));

    expect(mocks.placeRemote).not.toHaveBeenCalled();
    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.needsSavedArtwork);
  });

  it('reports a failure when the object has no layers the editor can render', async () => {
    mocks.placeRemote.mockResolvedValue({ layers: [], width: 1, height: 1 });
    const drop = renderPlace();

    await act(async () => drop(object, dropOn('5')));

    expect(mocks.placeObjectLayers).not.toHaveBeenCalled();
    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.placeFailed);
  });

  it('starts the request on press so the drop reuses it', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    const drop = renderPlace();

    await act(async () => {
      mocks.onItemPress?.(object);
      drop(object, dropOn('5'));
    });

    expect(mocks.placeRemote).toHaveBeenCalledTimes(1);
    expect(mocks.placeObjectLayers).toHaveBeenCalledTimes(1);
  });

  it('places a cached object without waiting and records the use in the background', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    const drop = renderPlace();
    await act(async () => drop(object, dropOn('5')));

    mocks.placeRemote.mockReturnValue(new Promise(() => {}));
    await act(async () => drop(object, dropOn('5')));

    expect(mocks.placeObjectLayers).toHaveBeenCalledTimes(2);
    expect(mocks.placeRemote).toHaveBeenCalledTimes(2);
  });

  it('centers the first click-insert on the visible board region', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    const click = renderClickInsert();

    await act(async () => click(object));

    // Visible center (200, 150) minus half the 40×20 object.
    expect(mocks.placeObjectLayers).toHaveBeenCalledWith(
      '5',
      placed.layers,
      180,
      140,
      40,
      20,
      0,
      7,
    );
  });

  it('cascades each click-insert by the copies of the same object already placed', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    mocks.layoutItems = [
      {
        id: '5',
        layers: [
          { type: 'OBJECT', objectRole: 'object', sourceObjectId: 7 },
          { type: 'OBJECT', objectRole: 'object', sourceObjectId: 7 },
          // Other library objects and local groups must not count.
          { type: 'OBJECT', objectRole: 'object', sourceObjectId: 8 },
          { type: 'OBJECT', objectRole: 'group' },
        ],
      },
    ];
    const click = renderClickInsert();

    await act(async () => click(object));

    // 2 copies × 10 screen px at zoom 0.5 = 40 board px on each axis.
    expect(mocks.placeObjectLayers).toHaveBeenCalledWith(
      '5',
      placed.layers,
      220,
      180,
      40,
      20,
      0,
      7,
    );
  });

  it('centers a different object even after other objects were click-inserted', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    mocks.layoutItems = [
      {
        id: '5',
        layers: [
          { type: 'OBJECT', objectRole: 'object', sourceObjectId: 8 },
          { type: 'OBJECT', objectRole: 'object', sourceObjectId: 8 },
        ],
      },
    ];
    const click = renderClickInsert();

    await act(async () => click(object));

    expect(mocks.placeObjectLayers).toHaveBeenCalledWith(
      '5',
      placed.layers,
      180,
      140,
      40,
      20,
      0,
      7,
    );
  });

  it('keeps drops on the drop point regardless of objects already placed', async () => {
    mocks.placeRemote.mockResolvedValue(placed);
    mocks.layoutItems = [
      { id: '5', layers: [{ type: 'OBJECT', objectRole: 'object', sourceObjectId: 7 }] },
    ];
    const drop = renderPlace();

    await act(async () => drop(object, dropOn('5')));

    expect(mocks.placeObjectLayers).toHaveBeenCalledWith('5', placed.layers, 80, 70, 40, 20, 0, 7);
  });

  it('retries after a failed request instead of reusing the failure', async () => {
    mocks.placeRemote.mockRejectedValueOnce(new Error('network'));
    mocks.placeRemote.mockResolvedValue(placed);
    const drop = renderPlace();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await act(async () => drop(object, dropOn('5')));
    await act(async () => drop(object, dropOn('5')));

    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.placeFailed);
    expect(mocks.placeObjectLayers).toHaveBeenCalledTimes(1);
  });

  it('shrinks an oversized object to fit the board on click-insert, children included', async () => {
    const child = {
      id: 'c1',
      type: 'IMAGE',
      xCoordinate: 0,
      yCoordinate: 0,
      width: 2000,
      height: 4000,
    };
    mocks.placeRemote.mockResolvedValue({ layers: [child], width: 2000, height: 4000 });
    const click = renderClickInsert();

    await act(async () => click(object));

    // Board 1000×1000 → fit 800 on the tightest axis: scale 0.2 → 400×800.
    const [, layers, x, y, width, height] = mocks.placeObjectLayers.mock.calls[0];
    expect(width).toBeCloseTo(400);
    expect(height).toBeCloseTo(800);
    expect(layers[0]).toMatchObject({ width: 400, height: 800, xCoordinate: 0, yCoordinate: 0 });
    // Stays inside the board after the clamp.
    expect(x + width).toBeLessThanOrEqual(1000);
    expect(y + height).toBeLessThanOrEqual(1000);
  });

  it('keeps the payload size of an object dropped on the board', async () => {
    const big = { layers: [{ id: 'l1' }], width: 2000, height: 4000 };
    mocks.placeRemote.mockResolvedValue(big);
    const drop = renderPlace();

    await act(async () => drop(object, dropOn('5')));

    expect(mocks.placeObjectLayers).toHaveBeenCalledWith(
      '5',
      big.layers,
      -900,
      -1920,
      2000,
      4000,
      0,
      7,
    );
  });
});
