import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import ColorFillSection from '@/components/artwork/editor/panels/text/ColorFillSection';
import StrokeSection from '@/components/artwork/editor/panels/text/StrokeSection';
import ShadowSection from '@/components/artwork/editor/panels/text/ShadowSection';
import PatternSection from '@/components/artwork/editor/panels/text/PatternSection';

vi.mock('@/hooks/editor/useRecentColors', () => ({
  useRecentColors: () => ({ colors: [], addColor: () => undefined }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
  useParams: () => ({ id: '42' }),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { success: vi.fn(), danger: vi.fn() },
}));

function layout(id: string, layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  };
}

function textLayer(id: string) {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id };
}

const store = () => useArtworkEditorStore.getState();

beforeEach(() => {
  store().hydrate({ layoutItems: [], activeLayoutId: '', selectedLayoutIds: [] });
  useArtworkEditorStore.setState({ selectedLayers: [], primarySelectedLayerId: null });
});

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * The multi-fill selector used to wrap fills in fresh objects, so `useShallow`
 * never saw two snapshots as equal and React hit "The result of getSnapshot
 * should be cached to avoid an infinite loop" (dev) / "Maximum update depth
 * exceeded". The loop only shows when a REAL text layer is selected (empty
 * selectors are shallow-equal); the sections also mount together in the real
 * panel, so render them as a composite.
 */
describe('text panel sections — stable getSnapshot under StrictMode', () => {
  it('mount + selection churn + payload writes do not loop', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    store().hydrate({
      layoutItems: [layout('layout-1', [textLayer('t1'), textLayer('t2')])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    store().selectLayer('layout-1', 't1', 'text');

    render(
      <StrictMode>
        <div>
          <ColorFillSection />
          <StrokeSection />
          <ShadowSection />
          <PatternSection />
        </div>
      </StrictMode>,
    );

    act(() => {
      store().setLayerSelection(
        [
          { id: 't1', mode: 'text' },
          { id: 't2', mode: 'text' },
        ],
        ['layout-1'],
      );
      store().selectLayer('layout-1', 't1', 'text');
      store().updateTextFont('layout-1', 't1', { size: 40 });
      store().updateTextBounds('layout-1', 't1', { width: 320, height: 140 });
      store().updateTextStroke('layout-1', 't1', { enabled: true });
      store().updateTextShadow('layout-1', 't1', { enabled: true });
      store().updateTextFill('layout-1', 't1', { color: '#ff00ff' });
    });

    const cachedSnapshotWarnings = errorSpy.mock.calls.filter((args) =>
      String(args[0]).includes('getSnapshot should be cached'),
    );
    expect(cachedSnapshotWarnings).toEqual([]);
  });
});
