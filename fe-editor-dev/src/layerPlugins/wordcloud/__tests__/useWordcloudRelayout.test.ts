import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import type { WcLayout } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { makeLayer } from './bake-fixtures';

const state = vi.hoisted(() => ({
  layer: null as ArtworkWordcloudLayer | null,
  /** What the store holds when a command runs (the selected layer unless a test changes it). */
  stored: null as ArtworkWordcloudLayer | null,
  applied: [] as ArtworkWordcloudLayer[],
  layouts: [] as Array<{ resolve: (layout: WcLayout) => void; seed: number }>,
  degraded: false,
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayerApply', () => ({
  useSelectedLayerApply: () => ({
    layoutId: 'layout-1',
    layer: state.layer,
    apply: (command: (layer: ArtworkWordcloudLayer) => ArtworkWordcloudLayer) => {
      if (!state.stored) return; // the layer was deleted: the store runs nothing
      const next = command(state.stored as ArtworkWordcloudLayer);
      state.applied.push(next);
      state.stored = next;
    },
  }),
}));
vi.mock('../ui/bakeWordcloudContent', () => ({
  loadLayerOutlines: async () => ({ get: () => null, degraded: state.degraded }),
}));
vi.mock('../ui/layout/wordcloud-layout-client', () => ({
  computeWordcloudLayout: (config: { seed: number }) =>
    new Promise((resolve) => {
      state.layouts.push({
        seed: config.seed,
        resolve: (layout) => resolve({ layout, skippedMain: false }),
      });
    }),
}));

import { useWordcloudRelayout } from '../ui/useWordcloudRelayout';
import { WcRelayoutOutcome } from '../ui/wordcloud-ui.enum';

const layoutFor = (seed: number): WcLayout => ({
  inputsHash: `h${seed}`,
  board: 500,
  placements: [],
});

async function settle() {
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  state.layer = makeLayer();
  state.stored = state.layer;
  state.applied = [];
  state.layouts = [];
  state.degraded = false;
});

describe('useWordcloudRelayout', () => {
  it('applies the edit and its layout in one command', async () => {
    const { result } = renderHook(() => useWordcloudRelayout());
    let done: Promise<WcRelayoutOutcome> = Promise.resolve(WcRelayoutOutcome.DROPPED);
    act(() => {
      done = result.current.relayout({ seed: 42 });
    });
    await settle();
    expect(state.layouts.map((l) => l.seed)).toEqual([42]);
    await act(async () => {
      state.layouts[0].resolve(layoutFor(42));
      await done;
    });
    expect(state.applied).toHaveLength(1);
    expect(state.applied[0].wordcloud).toMatchObject({ seed: 42, layout: layoutFor(42) });
    await expect(done).resolves.toBe(WcRelayoutOutcome.APPLIED);
  });

  it('drops an older request once a newer one started', async () => {
    const { result } = renderHook(() => useWordcloudRelayout());
    let first: Promise<WcRelayoutOutcome> = Promise.resolve(WcRelayoutOutcome.APPLIED);
    let second: Promise<WcRelayoutOutcome> = Promise.resolve(WcRelayoutOutcome.DROPPED);
    act(() => {
      first = result.current.relayout({ seed: 1 });
      second = result.current.relayout({ seed: 2 });
    });
    await settle();
    await act(async () => {
      state.layouts[0].resolve(layoutFor(1));
      state.layouts[1].resolve(layoutFor(2));
      expect(await first).toBe(WcRelayoutOutcome.DROPPED);
      expect(await second).toBe(WcRelayoutOutcome.APPLIED);
    });
    expect(state.applied.map((l) => l.wordcloud.seed)).toEqual([2]);
  });

  it('lays out again when the layer changed while computing', async () => {
    const { result } = renderHook(() => useWordcloudRelayout());
    let done: Promise<WcRelayoutOutcome> = Promise.resolve(WcRelayoutOutcome.DROPPED);
    act(() => {
      done = result.current.relayout({ seed: 9 });
    });
    await settle();
    // someone renamed the main word meanwhile
    const before = state.layer as ArtworkWordcloudLayer;
    state.stored = { ...before, wordcloud: { ...before.wordcloud, mainWords: ['NEW'] } };
    await act(async () => {
      state.layouts[0].resolve(layoutFor(9));
      await Promise.resolve();
      await Promise.resolve();
    });
    await settle();
    expect(state.layouts).toHaveLength(2);
    await act(async () => {
      state.layouts[1].resolve(layoutFor(99));
      await done;
    });
    const last = state.applied[state.applied.length - 1];
    expect(last.wordcloud).toMatchObject({ mainWords: ['NEW'], seed: 9, layout: layoutFor(99) });
  });

  it('keeps the layout when the board was only moved or repainted meanwhile', async () => {
    const { result } = renderHook(() => useWordcloudRelayout());
    let done: Promise<WcRelayoutOutcome> = Promise.resolve(WcRelayoutOutcome.DROPPED);
    act(() => {
      done = result.current.relayout({ seed: 5 });
    });
    await settle();
    const before = state.layer as ArtworkWordcloudLayer;
    state.stored = {
      ...before,
      xCoordinate: before.xCoordinate + 40,
      wordcloud: { ...before.wordcloud, backgroundColor: '#000000' },
    };
    const layout = {
      ...layoutFor(5),
      inputsHash: layoutInputsHash({ ...before.wordcloud, seed: 5 }),
    };
    await act(async () => {
      state.layouts[0].resolve(layout);
      expect(await done).toBe(WcRelayoutOutcome.APPLIED);
    });
    expect(state.layouts).toHaveLength(1);
    const last = state.applied[state.applied.length - 1];
    expect(last.xCoordinate).toBe(before.xCoordinate + 40);
    expect(last.wordcloud).toMatchObject({ seed: 5, backgroundColor: '#000000', layout });
  });

  it('applies nothing when a word has no outline (font not ready)', async () => {
    state.degraded = true;
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useWordcloudRelayout());
    let ok = WcRelayoutOutcome.APPLIED;
    await act(async () => {
      ok = await result.current.relayout({ seed: 3 });
    });
    expect(ok).toBe(WcRelayoutOutcome.FAILED);
    expect(state.layouts).toHaveLength(0);
    expect(state.applied).toHaveLength(0);
    errors.mockRestore();
  });

  it('reports dropped when the layer was deleted while computing', async () => {
    const { result } = renderHook(() => useWordcloudRelayout());
    let done: Promise<WcRelayoutOutcome> = Promise.resolve(WcRelayoutOutcome.APPLIED);
    act(() => {
      done = result.current.relayout({ seed: 4 });
    });
    await settle();
    state.stored = null;
    await act(async () => {
      state.layouts[0].resolve(layoutFor(4));
      expect(await done).toBe(WcRelayoutOutcome.DROPPED);
    });
    expect(state.applied).toHaveLength(0);
  });
});
