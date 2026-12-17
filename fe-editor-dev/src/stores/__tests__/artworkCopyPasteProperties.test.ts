import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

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

function textLayer(id: string, x: number, y: number) {
  return { ...createDefaultArtworkTextLayer({ x, y, zCoordinate: 1 }), id };
}

/** Đọc id an toàn khỏi union layer (có nhánh dto không có id). */
function layerId(layer: unknown): string {
  return typeof layer === 'object' && layer !== null && 'id' in layer
    ? String((layer as { id: unknown }).id)
    : '';
}

/** Tọa độ layer (throw nếu layer thiếu x/y — test fail rõ ràng thay vì NaN). */
function layerCoords(layer: unknown): { x: number; y: number } {
  const x = (layer as { xCoordinate?: number }).xCoordinate;
  const y = (layer as { yCoordinate?: number }).yCoordinate;
  if (x === undefined || y === undefined) throw new Error('layer missing coordinates');
  return { x, y };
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

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1', zCoordinate: 1 })]);
  useArtworkEditorStore.setState({ propertyClipboard: null });
});

describe('copy/paste layout properties (toàn bộ kể cả background)', () => {
  it('paste áp size/trạng thái/background + append layer (giữ tọa độ), giữ tên + layer cũ của đích', () => {
    seed([
      layout({
        id: 'src',
        name: 'Src layout',
        width: 700,
        height: 800,
        hidden: true,
        locked: true,
        background: {
          ...DEFAULT_LAYOUT_BACKGROUND,
          mode: 'custom',
          customColorHex: '#FF0000',
          customOpacity: 50,
        },
        layers: [textLayer('src-1', 10, 20), textLayer('src-2', 300, 400)],
      }),
      layout({
        id: 'dst',
        name: 'Dst layout',
        background: { ...DEFAULT_LAYOUT_BACKGROUND, customColorHex: '#123456' },
        layers: [textLayer('dst-1', 5, 5)],
      }),
    ]);

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst']);

    const dst = byId('dst');
    expect(dst?.width).toBe(700);
    expect(dst?.height).toBe(800);
    // Tên layout đích KHÔNG bị ghi đè bởi tên layout nguồn.
    expect(dst?.name).toBe('Dst layout');
    expect(dst?.hidden).toBe(true);
    expect(dst?.locked).toBe(true);
    // Background ĐƯỢC copy theo (mode + màu + opacity).
    expect(dst?.background.mode).toBe('custom');
    expect(dst?.background.customColorHex).toBe('#FF0000');
    expect(dst?.background.customOpacity).toBe(50);

    // Layer cũ giữ lại, layer nguồn được append cuối nhưng có id MỚI + lệch +10px
    // (cascade giống paste layer thường).
    const dstLayers = dst?.layers ?? [];
    expect(dstLayers).toHaveLength(3);
    expect(layerId(dstLayers[0])).toBe('dst-1');
    const srcLayers = byId('src')?.layers ?? [];
    expect(srcLayers).toHaveLength(2);
    const clone1Pos = layerCoords(dstLayers[1]);
    const clone2Pos = layerCoords(dstLayers[2]);
    expect(layerId(dstLayers[1])).not.toBe(layerId(srcLayers[0]));
    expect(clone1Pos.x).toBe(layerCoords(srcLayers[0]).x + 10);
    expect(clone1Pos.y).toBe(layerCoords(srcLayers[0]).y + 10);
    expect(clone2Pos.x).toBe(layerCoords(srcLayers[1]).x + 10);
  });

  it('clone layer có id MỚI — không tái dùng id nguồn', () => {
    seed([
      layout({ id: 'src', layers: [textLayer('src-1', 10, 20)] }),
      layout({ id: 'dst', layers: [] }),
    ]);

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst']);

    const pasted = byId('dst')?.layers?.[0];
    expect(layerId(pasted)).not.toBe('src-1');
  });

  it('paste sang nhiều layout đích → mỗi layout giữ tên riêng của nó', () => {
    seed([
      layout({ id: 'src', name: 'Banner' }),
      layout({ id: 'dst-a', name: 'Front' }),
      layout({ id: 'dst-b', name: 'Back' }),
    ]);

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst-a', 'dst-b']);

    expect(store().layoutItems.map((l) => l.name)).toEqual(['Banner', 'Front', 'Back']);
  });

  it('paste sang 2 layout đích → mỗi layout nhận bộ layer id riêng (không trùng)', () => {
    seed([
      layout({ id: 'src', layers: [textLayer('src-1', 10, 20)] }),
      layout({ id: 'dst-a', layers: [] }),
      layout({ id: 'dst-b', layers: [] }),
    ]);

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst-a', 'dst-b']);

    const a = layerId(byId('dst-a')?.layers?.[0]);
    const b = layerId(byId('dst-b')?.layers?.[0]);
    expect(a).not.toBe(b);
    expect(a).not.toBe('src-1');
    expect(b).not.toBe('src-1');
  });

  it('paste sang 2 layout đích → mỗi layout nhận background clone riêng (không alias cùng object)', () => {
    seed([
      layout({
        id: 'src',
        background: { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'custom', customColorHex: '#00FF00' },
      }),
      layout({ id: 'dst-a' }),
      layout({ id: 'dst-b' }),
    ]);

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst-a', 'dst-b']);

    const bgA = byId('dst-a')?.background;
    const bgB = byId('dst-b')?.background;
    expect(bgA?.customColorHex).toBe('#00FF00');
    expect(bgB?.customColorHex).toBe('#00FF00');
    // Không alias — mỗi layout sở hữu object riêng nên sửa bên này không ảnh hưởng bên kia.
    expect(bgA).not.toBe(bgB);
  });

  it('paste liên tục lệch thêm mỗi lần — lần 1 +10, lần 2 +20 (cascade)', () => {
    seed([
      layout({ id: 'src', layers: [textLayer('src-1', 10, 20)] }),
      layout({ id: 'dst', layers: [] }),
    ]);

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst']);
    store().pasteLayoutProperties(['dst']);

    const layers = byId('dst')?.layers ?? [];
    expect(layers).toHaveLength(2);
    expect(layerCoords(layers[0]).x).toBe(10 + 10);
    expect(layerCoords(layers[1]).x).toBe(10 + 20);
    expect(layerCoords(layers[0]).y).toBe(20 + 10);
    expect(layerCoords(layers[1]).y).toBe(20 + 20);
  });

  it('offset paste tính theo zoom — zoom 0.25 lệch 40 board-px (= 10px màn hình)', () => {
    seed([
      layout({ id: 'src', layers: [textLayer('src-1', 10, 20)] }),
      layout({ id: 'dst', layers: [] }),
    ]);
    useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 0.25 } });

    store().copyLayoutProperties('src');
    store().pasteLayoutProperties(['dst']);

    const pasted = byId('dst')?.layers?.[0];
    expect(layerCoords(pasted).x).toBe(10 + 40);
    expect(layerCoords(pasted).y).toBe(20 + 40);
    useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 1 } });
  });

  it('propertyClipboard null → paste no-op; sau copy → khác null', () => {
    seed([layout({ id: 'a', layers: [] }), layout({ id: 'b', layers: [textLayer('b-1', 0, 0)] })]);
    store().pasteLayoutProperties(['b']);
    expect(byId('b')?.layers?.length).toBe(1); // no-op

    store().copyLayoutProperties('a');
    expect(store().propertyClipboard).not.toBeNull();
  });
});
