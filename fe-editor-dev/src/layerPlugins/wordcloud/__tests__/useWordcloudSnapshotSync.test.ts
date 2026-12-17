import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import { layoutWordcloud } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import { isSnapshotCurrent } from '@makeit-pod/core/artwork/layers/wordcloud/engine/resolve-layout';
import type {
  WcLayout,
  WordcloudConfig,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import { computeWordcloudPaint } from '@makeit-pod/core/artwork/layers/wordcloud/paint/wordcloud-paint';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { makeLayer } from './bake-fixtures';
import { boxOutlines } from './engine-fixtures';

const state = vi.hoisted(() => ({
  stored: null as ArtworkWordcloudLayer | null,
  corrections: 0,
  markDirty: false as boolean | undefined,
  computed: 0,
  degraded: false,
}));

vi.mock('@/stores/artworkEditorStore', () => ({
  // No undo step: the hook must go through the store's correction path.
  applyLayoutCorrection: (mutate: () => void, options?: { markDirty?: boolean }) => {
    state.corrections++;
    state.markDirty = options?.markDirty;
    mutate();
  },
  useArtworkEditorStore: {
    getState: () => ({
      updateLayer: (
        _layoutId: string,
        _layerId: string,
        command: (layer: ArtworkWordcloudLayer) => ArtworkWordcloudLayer,
      ) => {
        if (state.stored) state.stored = command(state.stored);
      },
    }),
  },
}));
vi.mock('../ui/bakeWordcloudContent', () => ({
  computeWordcloudSnapshot: async (config: WordcloudConfig): Promise<WcLayout | null> => {
    state.computed++;
    if (state.degraded) return null;
    const { layout } = layoutWordcloud(config, boxOutlines, layoutInputsHash(config));
    return { ...layout, paint: computeWordcloudPaint(config, layout) };
  },
}));

import { SNAPSHOT_RETRY_MS, useWordcloudSnapshotSync } from '../ui/useWordcloudSnapshotSync';

async function settle() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  state.stored = makeLayer();
  state.corrections = 0;
  state.markDirty = false;
  state.computed = 0;
  state.degraded = false;
});

describe('useWordcloudSnapshotSync', () => {
  it('stores the drawn snapshot on a layer that has none, without an undo step', async () => {
    const layer = state.stored as ArtworkWordcloudLayer;
    renderHook(() => useWordcloudSnapshotSync('layout-1', layer));
    await settle();
    expect(state.corrections).toBe(1);
    // Document data, not a re-measure: the next save must carry it.
    expect(state.markDirty).toBe(true);
    expect(isSnapshotCurrent((state.stored as ArtworkWordcloudLayer).wordcloud)).toBe(true);
  });

  it('does nothing when the snapshot is already current', async () => {
    renderHook(() => useWordcloudSnapshotSync('layout-1', makeLayer()));
    await settle();
    const layer = state.stored as ArtworkWordcloudLayer;
    renderHook(() => useWordcloudSnapshotSync('layout-1', layer));
    await settle();
    expect(state.computed).toBe(1);
  });

  it('never freezes a cloud drawn while a font was missing', async () => {
    state.degraded = true;
    const layer = state.stored as ArtworkWordcloudLayer;
    renderHook(() => useWordcloudSnapshotSync('layout-1', layer));
    await settle();
    expect(state.corrections).toBe(0);
    expect(state.stored).toBe(layer);
  });

  it('retries once the font loads: a degraded first try still ends frozen', async () => {
    vi.useFakeTimers();
    try {
      state.degraded = true;
      const layer = state.stored as ArtworkWordcloudLayer;
      renderHook(() => useWordcloudSnapshotSync('layout-1', layer));
      await settle();
      expect(state.corrections).toBe(0);
      state.degraded = false;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(SNAPSHOT_RETRY_MS);
      });
      expect(state.computed).toBe(2);
      expect(isSnapshotCurrent((state.stored as ArtworkWordcloudLayer).wordcloud)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('an edit while the first snapshot computes: only the edited cloud is frozen', async () => {
    const first = state.stored as ArtworkWordcloudLayer;
    const edited: ArtworkWordcloudLayer = {
      ...first,
      wordcloud: { ...first.wordcloud, words: ['Edited', 'Words'] },
    };
    const { rerender } = renderHook(({ layer }) => useWordcloudSnapshotSync('layout-1', layer), {
      initialProps: { layer: first },
    });
    state.stored = edited;
    rerender({ layer: edited });
    await settle();
    const stored = (state.stored as ArtworkWordcloudLayer).wordcloud;
    expect(stored.words).toEqual(['Edited', 'Words']);
    expect(isSnapshotCurrent(stored)).toBe(true);
  });
});
