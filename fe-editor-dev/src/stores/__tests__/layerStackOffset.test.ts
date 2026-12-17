import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

const store = () => useArtworkEditorStore.getState();

function coords(layerId: string | null): { x: number; y: number } {
  const layers = store().layoutItems[0]?.layers ?? [];
  const layer = layers.find((l) => 'id' in l && l.id === layerId) as
    | { xCoordinate: number; yCoordinate: number }
    | undefined;
  if (!layer) throw new Error(`layer ${layerId} not found`);
  return { x: layer.xCoordinate, y: layer.yCoordinate };
}

beforeEach(() => {
  store().hydrate({
    layoutItems: [
      {
        id: 'layout-1',
        name: 'Layout #1',
        xCoordinate: 0,
        yCoordinate: 0,
        width: 4000,
        height: 4000,
        zCoordinate: 1,
        hidden: false,
        locked: false,
        background: { ...DEFAULT_LAYOUT_BACKGROUND },
        layers: [
          { ...createDefaultArtworkTextLayer({ x: 100, y: 200, zCoordinate: 1 }), id: 't1' },
        ],
      },
    ],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
  useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 0.25 }, layerClipboard: null });
});

describe('duplicate / paste layer offset follows the viewport zoom', () => {
  it('duplicateLayer shifts by 10 screen px (40 board px at zoom 0.25)', () => {
    const id = store().duplicateLayer('layout-1', 't1');
    expect(coords(id)).toEqual({ x: 140, y: 240 });
  });

  it('pasteLayer cascades by 10 screen px per paste', () => {
    store().copyLayer('layout-1', 't1');
    const first = store().pasteLayer();
    const second = store().pasteLayer();
    expect(coords(first)).toEqual({ x: 140, y: 240 });
    expect(coords(second)).toEqual({ x: 180, y: 280 });
  });

  it('uses 10 board px at zoom 1', () => {
    useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 1 } });
    const id = store().duplicateLayer('layout-1', 't1');
    expect(coords(id)).toEqual({ x: 110, y: 210 });
  });

  it('pasteLayer(targetLayoutId) lands in the given layout and activates it (right-click menu)', () => {
    store().hydrate({
      layoutItems: [
        {
          id: 'layout-1',
          name: 'Layout #1',
          xCoordinate: 0,
          yCoordinate: 0,
          width: 4000,
          height: 4000,
          zCoordinate: 1,
          hidden: false,
          locked: false,
          background: { ...DEFAULT_LAYOUT_BACKGROUND },
          layers: [
            { ...createDefaultArtworkTextLayer({ x: 100, y: 200, zCoordinate: 1 }), id: 't1' },
          ],
        },
        {
          id: 'layout-2',
          name: 'Layout #2',
          xCoordinate: 4000,
          yCoordinate: 0,
          width: 4000,
          height: 4000,
          zCoordinate: 1,
          hidden: false,
          locked: false,
          background: { ...DEFAULT_LAYOUT_BACKGROUND },
          layers: [],
        },
      ],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 0.25 }, layerClipboard: null });

    store().copyLayer('layout-1', 't1');
    const newId = store().pasteLayer('layout-2');

    expect(newId).not.toBeNull();
    const layout2 = store().layoutItems.find((l) => l.id === 'layout-2');
    expect(layout2?.layers?.length).toBe(1);
    // Layout vừa paste được active hóa — layer mới nằm ngay chỗ user chuột phải.
    expect(store().activeLayoutId).toBe('layout-2');
    expect(store().primarySelectedLayerId).toBe(newId);
  });
});
