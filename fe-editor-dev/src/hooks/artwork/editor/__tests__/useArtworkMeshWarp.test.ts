import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

const updateTextWarp = vi.fn();
const commitCanvas = vi.fn();

const selection = { selectedLayers: [] as Array<{ id: string }> };

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: Object.assign(
    (selector: (state: typeof selection) => unknown) => selector(selection),
    { getState: () => ({ updateTextWarp, commitCanvas }) },
  ),
  isArtworkTextLayer: (l: { type?: string }) => l?.type === 'TEXT',
}));

vi.mock('@/hooks/artwork/editor/warpText/useDistortTransformMode', () => ({
  useDistortTransformMode: () => ({
    setDistortMode: vi.fn(),
    exitTransformBeforeEdit: vi.fn(),
  }),
}));
vi.mock('@/hooks/artwork/editor/warpText/useWaveTransformMode', () => ({
  useWaveTransformMode: () => ({
    setWaveMode: vi.fn(),
    exitWaveTransformBeforeEdit: vi.fn(),
  }),
}));
vi.mock('@/hooks/artwork/editor/warpText/useWrapTransformMode', () => ({
  useWrapTransformMode: ({ wrapTextLayer }: { wrapTextLayer: ArtworkTextLayer | null }) => {
    const exitWrapTransformBeforeEdit = vi.fn((id: string) => {
      if (wrapTextLayer?.warp.type === 'wrap') {
        updateTextWarp('board-1', id, { type: 'wrap', payload: { mode: 'normal' } });
        commitCanvas();
      }
    });
    return {
      setWrapMode: vi.fn(),
      exitTransformBeforeEdit: exitWrapTransformBeforeEdit,
    };
  },
}));

const { useArtworkMeshWarp } = await import('@/hooks/artwork/editor/useArtworkMeshWarp');

const BOARD_ID = 'board-1';

function makeBoard(layers: ArtworkTextLayer[]): ArtworkLayoutItem {
  return {
    id: BOARD_ID,
    name: BOARD_ID,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: {} as never,
    layers,
  };
}

function textLayer(id: string, warp: Record<string, unknown>): ArtworkTextLayer {
  return { id, type: 'TEXT', content: '', font: {}, warp } as unknown as ArtworkTextLayer;
}

function wrapLayer(id: string, mode: 'normal' | 'transform' = 'normal'): ArtworkTextLayer {
  return textLayer(id, {
    type: 'wrap',
    payload: { mode, preset: 'bow-tie', curve: 100, uploadedShape: null },
  });
}

function distortLayer(id: string): ArtworkTextLayer {
  return textLayer(id, { type: 'distort', payload: {} });
}

function waveLayer(id: string): ArtworkTextLayer {
  return textLayer(id, { type: 'wave', payload: {} });
}

beforeEach(() => {
  updateTextWarp.mockClear();
  commitCanvas.mockClear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useArtworkMeshWarp — wrap wiring (US-07D)', () => {
  it('finds a wrap layer when the selected layer is a wrap text', () => {
    const layer = wrapLayer('l1');
    const board = makeBoard([layer]);
    const { result } = renderHook(() =>
      useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: 'l1' }),
    );
    expect(result.current.wrapTextLayer?.id).toBe('l1');
    expect(result.current.meshTextLayer?.id).toBe('l1');
  });

  it('returns null wrapTextLayer when a distort layer is selected', () => {
    const layer = distortLayer('l1');
    const board = makeBoard([layer]);
    const { result } = renderHook(() =>
      useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: 'l1' }),
    );
    expect(result.current.wrapTextLayer).toBeNull();
    // meshTextLayer still resolves to the distort layer.
    expect(result.current.meshTextLayer?.id).toBe('l1');
  });

  it('treats no layer as the warp layer while several layers are selected', () => {
    const layer = wrapLayer('l1');
    const board = makeBoard([layer]);
    selection.selectedLayers = [{ id: 'l1' }, { id: 'l2' }];
    const { result } = renderHook(() =>
      useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: 'l1' }),
    );
    selection.selectedLayers = [];
    expect(result.current.meshTextLayer).toBeNull();
  });

  it('returns null wrapTextLayer when nothing is selected', () => {
    const layer = wrapLayer('l1');
    const board = makeBoard([layer]);
    const { result } = renderHook(() =>
      useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: null }),
    );
    expect(result.current.wrapTextLayer).toBeNull();
    expect(result.current.meshTextLayer).toBeNull();
  });

  it('exposes setWrapMode and exitWrapTransformBeforeEdit', () => {
    const layer = wrapLayer('l1');
    const board = makeBoard([layer]);
    const { result } = renderHook(() =>
      useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: 'l1' }),
    );
    expect(typeof result.current.setWrapMode).toBe('function');
    expect(typeof result.current.exitWrapTransformBeforeEdit).toBe('function');
  });

  it('exitWrapTransformBeforeEdit exits a wrap layer in transform mode (EC-07)', () => {
    const layer = wrapLayer('l1', 'transform');
    const board = makeBoard([layer]);
    const { result } = renderHook(() =>
      useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: 'l1' }),
    );
    act(() => result.current.exitWrapTransformBeforeEdit('l1'));
    expect(updateTextWarp).toHaveBeenCalledWith(
      BOARD_ID,
      'l1',
      expect.objectContaining({ payload: expect.objectContaining({ mode: 'normal' }) }),
    );
    expect(commitCanvas).toHaveBeenCalledTimes(1);
  });

  it('meshTextLayer resolves in priority: distort > wave > wrap', () => {
    const dLayer = distortLayer('d1');
    const wLayer = waveLayer('w1');
    const wrapL = wrapLayer('wrap1');
    const board = makeBoard([dLayer, wLayer, wrapL]);

    // Select distort → mesh = distort.
    const { result, rerender } = renderHook(
      ({ sel }: { sel: string | null }) =>
        useArtworkMeshWarp({ board, allLayouts: [board], primarySelectedLayerId: sel }),
      { initialProps: { sel: 'd1' } },
    );
    expect(result.current.meshTextLayer?.id).toBe('d1');

    // Select wave → mesh = wave (distort is NOT selected so null).
    act(() => rerender({ sel: 'w1' }));
    expect(result.current.meshTextLayer?.id).toBe('w1');

    // Select wrap → mesh = wrap.
    act(() => rerender({ sel: 'wrap1' }));
    expect(result.current.meshTextLayer?.id).toBe('wrap1');
  });
});
