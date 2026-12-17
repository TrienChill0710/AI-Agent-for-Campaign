import type Konva from 'konva';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ARTWORK_BOARD_BACKGROUND_NODE_NAME,
  ARTWORK_CHROME_NODE_NAME,
  captureLayoutSnapshot,
  getCachedLayoutSnapshot,
  registerBoardStage,
  unregisterBoardStage,
} from '@/lib/artwork/objectThumbnail';

const BOARD_ID = 'board-1';

type NodeState = { visible: boolean; opacity: number; strokeEnabled: boolean };

function fakeNode(initial: Partial<NodeState> = {}) {
  const state: NodeState = { visible: true, opacity: 1, strokeEnabled: true, ...initial };
  const accessor =
    <K extends keyof NodeState>(key: K) =>
    (value?: NodeState[K]) => {
      if (value !== undefined) state[key] = value;
      return state[key];
    };
  return {
    state,
    visible: accessor('visible'),
    opacity: accessor('opacity'),
    strokeEnabled: accessor('strokeEnabled'),
    toCanvas: vi.fn((_config: unknown) => document.createElement('canvas')),
  };
}

type FakeNode = ReturnType<typeof fakeNode>;

function setupStage({
  zoom = 1,
  origin = { x: 0, y: 0 },
  background = fakeNode() as FakeNode | null,
  chrome = [] as FakeNode[],
}: {
  zoom?: number;
  origin?: { x: number; y: number };
  background?: FakeNode | null;
  chrome?: FakeNode[];
} = {}) {
  const group = {
    find: vi.fn((selector: string) => (selector === `.${ARTWORK_CHROME_NODE_NAME}` ? chrome : [])),
    findOne: vi.fn((selector: string) =>
      selector === `.${ARTWORK_BOARD_BACKGROUND_NODE_NAME}` ? (background ?? undefined) : undefined,
    ),
    getAbsolutePosition: () => origin,
    toCanvas: vi.fn((_config: unknown) => document.createElement('canvas')),
  };
  const stage = {
    scaleX: () => zoom,
    findOne: vi.fn((selector: string) => (selector === `#layout-${BOARD_ID}` ? group : undefined)),
  };
  registerBoardStage(BOARD_ID, stage as unknown as Konva.Stage);
  return { stage, group, background, chrome };
}

afterEach(() => {
  unregisterBoardStage(BOARD_ID);
  vi.restoreAllMocks();
  Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true });
});

describe('captureLayoutSnapshot', () => {
  it('returns null when the board has no registered stage', () => {
    expect(captureLayoutSnapshot(BOARD_ID, { width: 500, height: 500 })).toBeNull();
  });

  it('returns null when the stage has no group for the layout', () => {
    const { stage } = setupStage();
    stage.findOne.mockReturnValue(undefined);

    expect(captureLayoutSnapshot(BOARD_ID, { width: 500, height: 500 })).toBeNull();
  });

  it('returns null for an empty board', () => {
    const { group } = setupStage();

    expect(captureLayoutSnapshot(BOARD_ID, { width: 0, height: 500 })).toBeNull();
    expect(group.toCanvas).not.toHaveBeenCalled();
  });

  it('captures the background and the layers as two canvases over the board rect', () => {
    const { group, background } = setupStage({ zoom: 0.5, origin: { x: 120, y: 80 } });

    const snapshot = captureLayoutSnapshot(BOARD_ID, { width: 800, height: 400 });

    const config = { x: 120, y: 80, width: 400, height: 200, pixelRatio: 1 };
    expect(background?.toCanvas).toHaveBeenCalledWith(config);
    expect(group.toCanvas).toHaveBeenCalledWith(config);
    expect(snapshot?.background).toBe(background?.toCanvas.mock.results[0].value);
    expect(snapshot?.layers).toBe(group.toCanvas.mock.results[0].value);
  });

  it('captures the background at full opacity without its stroke, and the layers without it', () => {
    const chrome = [fakeNode(), fakeNode()];
    const background = fakeNode({ opacity: 0.3, strokeEnabled: true });
    const { group } = setupStage({ background, chrome });
    let backgroundAtCapture: NodeState | null = null;
    let backgroundAtLayersCapture: NodeState | null = null;
    let chromeAtCapture: boolean[] = [];
    background.toCanvas.mockImplementation(() => {
      backgroundAtCapture = { ...background.state };
      chromeAtCapture = chrome.map((node) => node.state.visible);
      return document.createElement('canvas');
    });
    group.toCanvas.mockImplementation(() => {
      backgroundAtLayersCapture = { ...background.state };
      return document.createElement('canvas');
    });

    captureLayoutSnapshot(BOARD_ID, { width: 500, height: 500 });

    expect(backgroundAtCapture).toEqual({ visible: true, opacity: 1, strokeEnabled: false });
    expect(backgroundAtLayersCapture).toMatchObject({ visible: false });
    expect(chromeAtCapture).toEqual([false, false]);
  });

  it('restores chrome and background state after capturing', () => {
    const visibleChrome = fakeNode();
    const hiddenChrome = fakeNode({ visible: false });
    const background = fakeNode({ opacity: 0.3, strokeEnabled: true });
    setupStage({ background, chrome: [visibleChrome, hiddenChrome] });

    captureLayoutSnapshot(BOARD_ID, { width: 500, height: 500 });

    expect(background.state).toEqual({ visible: true, opacity: 0.3, strokeEnabled: true });
    expect(visibleChrome.state.visible).toBe(true);
    expect(hiddenChrome.state.visible).toBe(false);
  });

  it('skips the background canvas when the background is hidden or missing', () => {
    const hidden = fakeNode({ visible: false });
    setupStage({ background: hidden });

    expect(captureLayoutSnapshot(BOARD_ID, { width: 500, height: 500 })?.background).toBeNull();
    expect(hidden.toCanvas).not.toHaveBeenCalled();
    expect(hidden.state.visible).toBe(false);

    setupStage({ background: null });
    const snapshot = captureLayoutSnapshot(BOARD_ID, { width: 500, height: 500 });
    expect(snapshot?.background).toBeNull();
    expect(snapshot?.layers).toBeInstanceOf(HTMLCanvasElement);
  });

  it('uses the device pixel ratio for small boards and caps the longest side at 1024px', () => {
    Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true });
    const { group } = setupStage();

    captureLayoutSnapshot(BOARD_ID, { width: 500, height: 300 });
    captureLayoutSnapshot(BOARD_ID, { width: 4096, height: 2048 });

    expect(group.toCanvas.mock.calls[0][0]).toMatchObject({ pixelRatio: 2 });
    expect(group.toCanvas.mock.calls[1][0]).toMatchObject({ pixelRatio: 0.25 });
  });

  it('restores the nodes, logs and returns null when the capture throws', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const chrome = [fakeNode()];
    const background = fakeNode({ opacity: 0.5 });
    const { group } = setupStage({ background, chrome });
    group.toCanvas.mockImplementation(() => {
      throw new Error('tainted canvas');
    });
    const board = { width: 500, height: 500 };

    expect(captureLayoutSnapshot(BOARD_ID, board)).toBeNull();

    expect(consoleError).toHaveBeenCalled();
    expect(background.state).toEqual({ visible: true, opacity: 0.5, strokeEnabled: true });
    expect(chrome[0].state.visible).toBe(true);
    expect(getCachedLayoutSnapshot(board, 1)).toBeNull();
  });
});

describe('getCachedLayoutSnapshot', () => {
  it('returns the last snapshot for the same board object and zoom', () => {
    setupStage({ zoom: 0.5 });
    const board = { width: 500, height: 500 };

    const snapshot = captureLayoutSnapshot(BOARD_ID, board);

    expect(snapshot).not.toBeNull();
    expect(getCachedLayoutSnapshot(board, 0.5)).toBe(snapshot);
  });

  it('misses when the zoom or the board object changed', () => {
    setupStage({ zoom: 0.5 });
    const board = { width: 500, height: 500 };
    captureLayoutSnapshot(BOARD_ID, board);

    expect(getCachedLayoutSnapshot(board, 1)).toBeNull();
    expect(getCachedLayoutSnapshot({ ...board }, 0.5)).toBeNull();
  });

  it('keeps only the most recent snapshot', () => {
    setupStage();
    const first = { width: 500, height: 500 };
    const second = { width: 600, height: 600 };
    captureLayoutSnapshot(BOARD_ID, first);
    const latest = captureLayoutSnapshot(BOARD_ID, second);

    expect(getCachedLayoutSnapshot(first, 1)).toBeNull();
    expect(getCachedLayoutSnapshot(second, 1)).toBe(latest);
  });
});
