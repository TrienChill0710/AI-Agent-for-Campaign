import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { applyLayoutCorrection, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

const store = () => useArtworkEditorStore.getState();
const layers = () => store().layoutItems[0].layers ?? [];
const text = (id: string, x: number) =>
  ({
    id,
    type: 'TEXT',
    mode: 'text',
    xCoordinate: x,
    yCoordinate: 0,
    width: 100,
    height: 20,
    zCoordinate: 1,
    rotation: 0,
    transform: { flipX: false, flipY: false },
  }) as never;

/** What `useFitLayoutSync` does once a placed object's text renders: grow its height. */
function remeasurePlacedText(height = 33) {
  const object = layers().find((layer) => layer.type === 'OBJECT') as
    | ArtworkObjectLayer
    | undefined;
  const child = object?.layers[0];
  if (!object || !child || child.height === height) return;
  applyLayoutCorrection(() =>
    useArtworkEditorStore.setState({
      layoutItems: store().layoutItems.map((item) => ({
        ...item,
        layers: item.layers?.map((layer) =>
          layer === object
            ? { ...object, layers: object.layers.map((c) => (c === child ? { ...c, height } : c)) }
            : layer,
        ),
      })),
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  store().hydrate({
    layoutItems: [
      {
        id: '5',
        name: 'Layout',
        xCoordinate: 0,
        yCoordinate: 0,
        width: 500,
        height: 500,
        zCoordinate: 1,
        hidden: false,
        locked: false,
        background: { ...DEFAULT_LAYOUT_BACKGROUND },
        layers: [],
      },
    ],
    activeLayoutId: '5',
    selectedLayoutIds: ['5'],
  });
});

describe('text re-measure vs undo history', () => {
  it('undoes a placed object even though its text re-measures after render', () => {
    store().placeObjectLayers('5', [text('a', 0), text('b', 50)], 100, 100, 150, 20, 0);
    store().commitCanvas();
    remeasurePlacedText();
    vi.advanceTimersByTime(500);
    store().addImageLayer('5', 10, 10);
    store().commitCanvas();

    store().undo();
    remeasurePlacedText();
    vi.advanceTimersByTime(500);
    expect(layers().map((layer) => layer.type)).toEqual(['OBJECT']);

    store().undo();
    vi.advanceTimersByTime(500);
    expect(layers()).toEqual([]);
    expect(store().canRedo).toBe(true);
  });

  it('keeps a pending edit as its own undo step when a re-measure lands before it commits', () => {
    store().placeObjectLayers('5', [text('a', 0)], 100, 100, 100, 20, 0);
    store().commitCanvas();
    store().addImageLayer('5', 10, 10); // debounced, not committed yet
    remeasurePlacedText();
    vi.advanceTimersByTime(500);

    store().undo();
    expect(layers().map((layer) => layer.type)).toEqual(['OBJECT']);
  });
});
