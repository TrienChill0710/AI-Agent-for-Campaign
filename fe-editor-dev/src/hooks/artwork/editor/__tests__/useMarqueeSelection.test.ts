import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type Konva from 'konva';
import type React from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

const setLayerSelection = vi.fn();
const marqueeState: { hitLayerIds: ReadonlySet<string> } = { hitLayerIds: new Set() };
const setMarqueeHitLayerIds = vi.fn((ids: ReadonlySet<string>) => {
  marqueeState.hitLayerIds = ids;
});

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: {
    getState: () => ({
      camera: { x: 0, y: 0, zoom: 1 },
      isPanning: false,
      setLayerSelection,
      marqueeHitLayerIds: marqueeState.hitLayerIds,
      setMarqueeHitLayerIds,
    }),
  },
}));

vi.mock('@/lib/artwork/layerSet', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/artwork/layerSet')>()),
  isSelectableArtworkLayer: (layer: unknown): boolean =>
    typeof layer === 'object' && layer !== null && 'id' in layer,
  getArtworkLayerKind: (layer: { type?: string }) => (layer?.type === 'OBJECT' ? 'object' : 'text'),
}));

const { useMarqueeSelection } = await import('@/hooks/artwork/editor/useMarqueeSelection');

type Handlers = ReturnType<typeof useMarqueeSelection>;

function makeViewport() {
  const el = document.createElement('div');
  el.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 1000,
      bottom: 800,
      width: 1000,
      height: 800,
      toJSON: () => ({}),
    }) as DOMRect;
  return el;
}

function pointerEvent(
  props: Partial<{
    button: number;
    clientX: number;
    clientY: number;
    defaultPrevented: boolean;
    target: EventTarget;
  }> = {},
) {
  return {
    button: 0,
    clientX: 0,
    clientY: 0,
    defaultPrevented: false,
    target: document.createElement('div'),
    ...props,
  } as unknown as React.PointerEvent<HTMLDivElement>;
}

function makeLayer(id: string, x: number, y: number, w = 100, h = 100, hidden = false) {
  return { id, type: 'TEXT', xCoordinate: x, yCoordinate: y, width: w, height: h, hidden };
}

function makeObjectLayer(
  id: string,
  x: number,
  y: number,
  children: ReturnType<typeof makeLayer>[],
  w = 200,
  h = 200,
) {
  return {
    id,
    type: 'OBJECT',
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
    rotation: 0,
    layers: children,
  };
}

function makeLayout(
  id: string,
  layers: Record<string, unknown>[] = [],
  overrides: Partial<{
    isCanvas: boolean;
    hidden: boolean;
    xCoordinate: number;
    yCoordinate: number;
    width: number;
    height: number;
  }> = {},
) {
  return {
    id,
    isCanvas: false,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    layers,
    ...overrides,
  };
}

function setup(
  opts: {
    layouts?: ReturnType<typeof makeLayout>[];
    isDisabled?: boolean;
    hitShape?: { name: () => string; getAttr: (attr: string) => unknown } | null;
  } = {},
) {
  const viewport = makeViewport();
  const overlay = document.createElement('div');
  const stage = { getIntersection: vi.fn(() => opts.hitShape ?? null) };
  const suppressNextBoardClickRef = { current: false };
  const eventHandlers = {
    onPointerDown: vi.fn(),
    onPointerMove: vi.fn(),
    onPointerUp: vi.fn(),
  };
  const setSelectedLayoutIds = vi.fn();
  const clearSelection = vi.fn();

  const layouts = opts.layouts ?? [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])];

  const { result, unmount } = renderHook(() =>
    useMarqueeSelection({
      viewportRef: { current: viewport } as React.RefObject<HTMLDivElement | null>,
      stageRef: { current: stage } as unknown as React.RefObject<Konva.Stage | null>,
      eventHandlers,
      isDisabled: opts.isDisabled ?? false,
      safeLayoutItems: layouts as unknown as ArtworkLayoutItem[],
      setSelectedLayoutIds,
      clearSelection,
      overlayRef: { current: overlay } as React.RefObject<HTMLDivElement | null>,
      suppressNextBoardClickRef: suppressNextBoardClickRef as React.RefObject<boolean>,
    }),
  );

  return {
    result,
    unmount,
    stage,
    suppressNextBoardClickRef,
    setSelectedLayoutIds,
    clearSelection,
  };
}

function down(r: { current: Handlers }, x: number, y: number, target?: EventTarget) {
  act(() => r.current.handleViewportPointerDown(pointerEvent({ clientX: x, clientY: y, target })));
}
function move(r: { current: Handlers }, x: number, y: number) {
  act(() => r.current.handleViewportPointerMove(pointerEvent({ clientX: x, clientY: y })));
}
function up(r: { current: Handlers }) {
  act(() => r.current.stopViewportInteractions());
}

beforeEach(() => {
  setLayerSelection.mockReset();
  setMarqueeHitLayerIds.mockClear();
  marqueeState.hitLayerIds = new Set();
});
afterEach(() => vi.clearAllMocks());

describe('useMarqueeSelection', () => {
  describe('marquee layer selection (partial intersection)', () => {
    it('selects a single layer and suppresses board click', () => {
      const { result, suppressNextBoardClickRef, setSelectedLayoutIds } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      up(result);

      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'layer-1', mode: 'text' }],
        ['layout-1'],
      );
      expect(setSelectedLayoutIds).not.toHaveBeenCalled();
      expect(suppressNextBoardClickRef.current).toBe(true);
    });

    it('selects multiple layers in the same layout', () => {
      const { result, suppressNextBoardClickRef } = setup({
        layouts: [
          makeLayout('layout-1', [makeLayer('layer-1', 100, 100), makeLayer('layer-2', 300, 300)]),
        ],
      });

      down(result, 50, 50);
      move(result, 450, 450);
      up(result);

      expect(setLayerSelection).toHaveBeenCalledWith(
        [
          { id: 'layer-1', mode: 'text' },
          { id: 'layer-2', mode: 'text' },
        ],
        ['layout-1'],
      );
      expect(suppressNextBoardClickRef.current).toBe(true);
    });
  });

  describe('hierarchical: fully contained layout', () => {
    it('selects layout (not children) when marquee fully contains it', () => {
      const { result, setSelectedLayoutIds, suppressNextBoardClickRef } = setup({
        layouts: [
          makeLayout('layout-1', [makeLayer('layer-1', 100, 100)], {
            width: 300,
            height: 300,
          }),
        ],
      });

      // Marquee (-10,-10)→(320,320) fully contains layout (0-300, 0-300)
      down(result, -10, -10);
      move(result, 320, 320);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-1'], 'layout-1');
      expect(suppressNextBoardClickRef.current).toBe(true);
    });

    it('selects multiple fully-contained layouts', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('layout-a', [makeLayer('layer-a1', 50, 50)], {
            xCoordinate: 0,
            width: 200,
            height: 200,
          }),
          makeLayout('layout-b', [makeLayer('layer-b1', 50, 50)], {
            xCoordinate: 400,
            width: 200,
            height: 200,
          }),
        ],
      });

      // Marquee (-10,-10)→(620,220) fully contains both layouts
      down(result, -10, -10);
      move(result, 620, 220);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-a', 'layout-b'], 'layout-b');
    });
  });

  describe('hierarchical: fully contained group (Object layer)', () => {
    it('selects group when marquee fully contains it', () => {
      const group = makeObjectLayer('group-1', 100, 100, [
        makeLayer('child-1', 10, 10),
        makeLayer('child-2', 100, 100),
      ]);
      const { result, suppressNextBoardClickRef } = setup({
        layouts: [makeLayout('layout-1', [group])],
      });

      // Marquee (90,90)→(310,310) fully contains group (100-300, 100-300)
      down(result, 90, 90);
      move(result, 310, 310);
      up(result);

      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'group-1', mode: 'object' }],
        ['layout-1'],
      );
      expect(suppressNextBoardClickRef.current).toBe(true);
    });

    it('drills into group children when partially intersecting', () => {
      // Group at (100,100) size 200x200 → world bounds 100-300, 100-300
      // Child-1 at (10,10) within group → world 110-210, 110-210
      // Child-2 at (100,100) within group → world 200-300, 200-300
      const group = makeObjectLayer('group-1', 100, 100, [
        makeLayer('child-1', 10, 10),
        makeLayer('child-2', 100, 100),
      ]);
      const { result } = setup({
        layouts: [makeLayout('layout-1', [group])],
      });

      // Marquee (105,105)→(180,180) — intersects group, hits child-1 only
      // child-1 world: 110-210, child-2 world: 200-300 → 180 < 200 misses child-2
      down(result, 105, 105);
      move(result, 180, 180);
      up(result);

      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'child-1', mode: 'text' }],
        ['layout-1'],
      );
    });
  });

  describe('hierarchical: mixed fully-contained + partial', () => {
    it('selects fully-contained layout via selectedLayoutIds + partial layers via setLayerSelection', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('layout-a', [makeLayer('layer-a1', 50, 50)], {
            width: 200,
            height: 200,
          }),
          makeLayout('layout-b', [makeLayer('layer-b1', 50, 50)], {
            xCoordinate: 400,
            width: 500,
            height: 500,
          }),
        ],
      });

      // Marquee (-10,-10)→(500,200):
      // - Fully contains layout-a (0-200, 0-200)
      // - Partially intersects layout-b (400-900, 0-500): hits layer-b1 (450-550, 50-150)
      down(result, -10, -10);
      move(result, 500, 200);
      up(result);

      // setLayerSelection with layer-b1 + both layouts in selectedLayoutIds
      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'layer-b1', mode: 'text' }],
        ['layout-b', 'layout-a'],
      );
      expect(setSelectedLayoutIds).not.toHaveBeenCalled();
    });
  });

  describe('marquee layout selection (no layers hit)', () => {
    it('selects intersecting layout when no layers are hit', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 400, 400)])],
      });

      // Marquee (50-100) — intersects layout (0-500) but not layer (400-500)
      down(result, 50, 50);
      move(result, 100, 100);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-1'], 'layout-1');
    });

    it('clears selection when marquee intersects nothing', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      // Marquee (600-700) — outside layout bounds (0-500)
      down(result, 600, 600);
      move(result, 700, 700);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith([], undefined);
    });
  });

  describe('virtual canvas layout exclusion', () => {
    it('does not select the virtual canvas layout alongside an intersecting board', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('__canvas__', [], {
            isCanvas: true,
            xCoordinate: 0,
            yCoordinate: 0,
            width: 0,
            height: 0,
          }),
          // Board offset from the canvas origin — marquee selects the board only,
          // never the canvas. Selecting both would make the multi-layout chrome
          // span from the canvas origin and render a frame larger than the board.
          makeLayout('layout-1', [makeLayer('layer-1', 400, 400)], {
            xCoordinate: 100,
            yCoordinate: 100,
            width: 500,
            height: 500,
          }),
        ],
      });

      // Tiny marquee (250-300) inside the board — no layer hit (layer at 500-600)
      down(result, 250, 250);
      move(result, 300, 300);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-1'], 'layout-1');
    });

    it('still selects free-floating canvas layers via marquee', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('__canvas__', [makeLayer('float-1', 10, 10)], {
            isCanvas: true,
            xCoordinate: 0,
            yCoordinate: 0,
            width: 0,
            height: 0,
          }),
        ],
      });

      // Marquee (0-100) hits the free-floating layer on the canvas layout
      down(result, 0, 0);
      move(result, 100, 100);
      up(result);

      // Layer selection path: hitLayers present → setLayerSelection (not layout ids)
      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'float-1', mode: 'text' }],
        ['__canvas__'],
      );
      expect(setSelectedLayoutIds).not.toHaveBeenCalled();
    });
  });

  describe('suppressNextBoardClickRef', () => {
    it('does not suppress when no drag occurred (plain click)', () => {
      const { result, suppressNextBoardClickRef } = setup();

      down(result, 50, 50);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(suppressNextBoardClickRef.current).toBe(false);
    });

    it('suppresses after marquee drag even with zero hits', () => {
      const { result, suppressNextBoardClickRef } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 600, 600);
      move(result, 700, 700);
      up(result);

      expect(suppressNextBoardClickRef.current).toBe(true);
    });
  });

  describe('pointer down bail-out', () => {
    it('bails out when pointer down hits a Konva layer shape', () => {
      const { result, stage, clearSelection, suppressNextBoardClickRef } = setup({
        hitShape: { name: () => 'text-layer', getAttr: () => false },
      });

      const canvas = document.createElement('canvas');
      down(result, 150, 150, canvas);

      expect(stage.getIntersection).toHaveBeenCalled();
      expect(clearSelection).not.toHaveBeenCalled();

      up(result);
      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(suppressNextBoardClickRef.current).toBe(false);
    });

    it('starts marquee when pointer down hits board background', () => {
      const { result, clearSelection } = setup({
        hitShape: { name: () => '__board_background__', getAttr: () => false },
      });

      const canvas = document.createElement('canvas');
      down(result, 50, 50, canvas);

      expect(clearSelection).not.toHaveBeenCalled();

      move(result, 250, 250);
      up(result);

      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'layer-1', mode: 'text' }],
        ['layout-1'],
      );
    });
  });

  describe('disabled state', () => {
    it('does not start marquee when disabled', () => {
      const { result, suppressNextBoardClickRef } = setup({ isDisabled: true });

      down(result, 50, 50);
      move(result, 250, 250);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(suppressNextBoardClickRef.current).toBe(false);
    });
  });

  describe('hidden boards and layers are excluded from marquee', () => {
    it('does not select a hidden board that the marquee fully contains', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('layout-hidden', [makeLayer('layer-h', 50, 50)], {
            width: 300,
            height: 300,
            hidden: true,
          }),
        ],
      });

      // Marquee (-10,-10)→(320,320) fully contains the hidden layout — nothing
      // selectable, so the marquee clears the selection instead.
      down(result, -10, -10);
      move(result, 320, 320);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith([], undefined);
    });

    it('selects only the visible board when a marquee covers a hidden and a visible board', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('layout-hidden', [makeLayer('layer-h', 50, 50)], {
            width: 200,
            height: 200,
            hidden: true,
          }),
          makeLayout('layout-visible', [makeLayer('layer-v', 50, 50)], {
            xCoordinate: 400,
            width: 200,
            height: 200,
          }),
        ],
      });

      // Marquee (-10,-10)→(620,220) fully contains both — the hidden board is skipped.
      down(result, -10, -10);
      move(result, 620, 220);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-visible'], 'layout-visible');
    });

    it('does not select a hidden layer inside a visible board', () => {
      const { result } = setup({
        layouts: [
          makeLayout('layout-1', [
            makeLayer('layer-hidden', 100, 100, 100, 100, true),
            makeLayer('layer-visible', 300, 300),
          ]),
        ],
      });

      // Marquee (50,50)→(450,450) intersects the layout (not fully contained) and
      // covers both layers — only the visible one is selected.
      down(result, 50, 50);
      move(result, 450, 450);
      up(result);

      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'layer-visible', mode: 'text' }],
        ['layout-1'],
      );
    });

    it('falls back to intersecting-layout selection when only hidden layers are covered', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-hidden', 100, 100, 100, 100, true)])],
      });

      // Marquee (50,50)→(450,450) covers the hidden layer only — no layer hits, so
      // the intersecting layout is selected instead.
      down(result, 50, 50);
      move(result, 450, 450);
      up(result);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-1'], 'layout-1');
    });
  });

  // Issue #646: elements under the marquee must show their highlight while dragging.
  // The highlight is a preview (hit ids in the store, drawn as the hover border) —
  // the selection itself is still committed once, on release, so dragging does not
  // re-render the editor, toolbars and property panel on every hit change.
  describe('highlight preview while dragging', () => {
    let now = 1000;
    // Hit tests are throttled to one per frame — step the clock past it between moves.
    const nextFrame = () => {
      now += 20;
    };
    const lastPreview = () => [...(setMarqueeHitLayerIds.mock.lastCall?.[0] ?? [])];

    beforeEach(() => {
      now = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => now);
    });
    afterEach(() => vi.restoreAllMocks());

    it('highlights the hit layer before the pointer is released', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);

      // The layer, plus the board that holds it — release selects that board too.
      expect(lastPreview()).toEqual(['layer-1', 'layout-1']);
    });

    it('does not commit the selection until the pointer is released', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);

      expect(setLayerSelection).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).not.toHaveBeenCalled();
    });

    it('updates the highlight as the marquee grows over more layers', () => {
      const { result } = setup({
        layouts: [
          makeLayout('layout-1', [makeLayer('layer-1', 100, 100), makeLayer('layer-2', 300, 300)]),
        ],
      });

      down(result, 50, 50);
      move(result, 150, 150);
      nextFrame();
      move(result, 450, 450);

      expect(lastPreview()).toEqual(['layer-1', 'layer-2', 'layout-1']);
    });

    it('does not rewrite the highlight while the hit set is unchanged', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      nextFrame();
      move(result, 260, 260);

      expect(setMarqueeHitLayerIds).toHaveBeenCalledTimes(1);
    });

    it('moves the highlight to the board when the marquee shrinks off the layer', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      nextFrame();
      move(result, 80, 80);

      expect(setMarqueeHitLayerIds).toHaveBeenCalledTimes(2);
      // Release now selects the intersecting board (no layer is hit).
      expect(lastPreview()).toEqual(['layout-1']);
    });

    it('clears the highlight on release and commits the selection', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      up(result);

      expect(setMarqueeHitLayerIds).toHaveBeenCalledTimes(2);
      expect(lastPreview()).toEqual([]);
      expect(setLayerSelection).toHaveBeenCalledWith(
        [{ id: 'layer-1', mode: 'text' }],
        ['layout-1'],
      );
    });
  });
  // Review I1: the highlight must show exactly what releasing will select —
  // boards included — so it is built from the same resolution as the commit.
  describe('highlight preview matches what release selects', () => {
    let now = 1000;
    const nextFrame = () => {
      now += 20;
    };
    const lastPreview = () => [...(setMarqueeHitLayerIds.mock.lastCall?.[0] ?? [])];

    beforeEach(() => {
      now = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => now);
    });
    afterEach(() => vi.restoreAllMocks());

    it('highlights a fully contained board, not its layers', () => {
      const { result, setSelectedLayoutIds } = setup({
        layouts: [
          makeLayout('layout-1', [makeLayer('layer-1', 100, 100)], { width: 300, height: 300 }),
        ],
      });

      down(result, -10, -10);
      move(result, 320, 320);

      expect(lastPreview()).toEqual(['layout-1']);
      up(result);
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['layout-1'], 'layout-1');
    });

    it('highlights the intersecting board when no layer is hit', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 400, 400)])],
      });

      down(result, 50, 50);
      move(result, 100, 100);

      expect(lastPreview()).toEqual(['layout-1']);
    });

    it('highlights hit layers together with fully contained boards', () => {
      const { result } = setup({
        layouts: [
          makeLayout('layout-a', [makeLayer('layer-a1', 50, 50)], { width: 200, height: 200 }),
          makeLayout('layout-b', [makeLayer('layer-b1', 50, 50)], {
            xCoordinate: 400,
            width: 500,
            height: 500,
          }),
        ],
      });

      // Fully contains layout-a (0-200), crosses layout-b and its layer-b1 (450-550, 50-150).
      down(result, -10, -10);
      move(result, 500, 210);

      expect(lastPreview()).toEqual(['layer-b1', 'layout-b', 'layout-a']);
    });

    it("uses the board's layout id, which the board border listens to", () => {
      const board = makeLayout('layout-1', [], { width: 300, height: 300 });
      const { result } = setup({ layouts: [board] });

      down(result, -10, -10);
      move(result, 320, 320);

      expect(lastPreview()).toEqual(['layout-1']);
    });

    it('does not rewrite the highlight when only boards it ignores change', () => {
      const { result } = setup({
        layouts: [
          makeLayout('layout-1', [makeLayer('layer-1', 100, 100)]),
          makeLayout('layout-2', [], { xCoordinate: 600, width: 200, height: 200 }),
        ],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      nextFrame();
      // Now also crosses the empty layout-2: the hit set changes, the selection does not.
      move(result, 650, 250);

      expect(setMarqueeHitLayerIds).toHaveBeenCalledTimes(1);
    });
  });

  // Review I3/I4: a highlight left behind would outline layers with no marquee on screen.
  describe('highlight preview is never left behind', () => {
    beforeEach(() => {
      vi.spyOn(performance, 'now').mockImplementation(() => 1000);
    });
    afterEach(() => vi.restoreAllMocks());

    it('clears a leftover highlight on the next pointer down', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      // The release was lost (pointer let go outside the viewport).
      down(result, 600, 600);

      expect(marqueeState.hitLayerIds.size).toBe(0);
    });

    it('clears the highlight on release even when the drag state was reset', () => {
      const { result } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      // A new press resets the drag state; a highlight still on screen must go on release.
      down(result, 600, 600);
      marqueeState.hitLayerIds = new Set(['layer-1']);
      up(result);

      expect(marqueeState.hitLayerIds.size).toBe(0);
    });

    it('clears the highlight when the editor unmounts mid-drag', () => {
      const { result, unmount } = setup({
        layouts: [makeLayout('layout-1', [makeLayer('layer-1', 100, 100)])],
      });

      down(result, 50, 50);
      move(result, 250, 250);
      unmount();

      expect(marqueeState.hitLayerIds.size).toBe(0);
    });

    it('does not write the store on pointer up when there is nothing to clear', () => {
      const { result } = setup();

      down(result, 50, 50);
      up(result);

      expect(setMarqueeHitLayerIds).not.toHaveBeenCalled();
    });
  });
});
