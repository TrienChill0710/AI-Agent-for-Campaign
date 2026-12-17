import { act, fireEvent, render, screen, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { resolveContrastStrokeColor, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import StrokeSection from '@/components/artwork/editor/panels/text/StrokeSection';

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

function textLayer(id: string): ArtworkTextLayer {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id };
}

const store = () => useArtworkEditorStore.getState();

function getStrokeOf(layerId: string) {
  const layout = store().layoutItems.find((l) => l.id === 'layout-1');
  const layer = (layout?.layers ?? []).find(
    (l): l is ArtworkTextLayer =>
      l.type === 'TEXT' && !Array.isArray(l) && 'id' in l && String(l.id) === layerId,
  );
  if (!layer) throw new Error(`text layer ${layerId} not found`);
  return layer.stroke;
}

beforeEach(() => {
  store().hydrate({ layoutItems: [], activeLayoutId: '', selectedLayoutIds: [] });
  useArtworkEditorStore.setState({ selectedLayers: [], primarySelectedLayerId: null });
});

describe('StrokeSection toggle parity with pre-refactor behaviour', () => {
  it('toggle matches the OLD hook targets (single selection)', () => {
    store().hydrate({
      layoutItems: [layout('layout-1', [textLayer('t1'), textLayer('t2')])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    store().selectLayer('layout-1', 't1', 'text');

    // Old hook behaviour (still in the tree, unchanged by the refactor).
    const { result } = renderHook(() => useArtworkTextPropertyActions());
    const oldTargets = result.current.targetIds;

    render(
      <StrictMode>
        <StrokeSection />
      </StrictMode>,
    );

    act(() => {
      fireEvent.click(screen.getByLabelText('Toggle stroke section'));
    });

    expect(oldTargets).toEqual(['t1']);
    const stroke = getStrokeOf('t1');
    expect(stroke.enabled).toBe(true);
    expect(stroke.weight).toBe(1); // 0 -> max(1, ...)
    expect(stroke.color).toBe(resolveContrastStrokeColor(store().getLayoutBackground('layout-1')));

    // Toggle off again.
    act(() => {
      fireEvent.click(screen.getByLabelText('Toggle stroke section'));
    });
    expect(getStrokeOf('t1').enabled).toBe(false);
  });

  it('toggle broadcasts to every selected text layer (multi selection)', () => {
    store().hydrate({
      layoutItems: [layout('layout-1', [textLayer('t1'), textLayer('t2')])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', 't2', 'text');

    const { result } = renderHook(() => useArtworkTextPropertyActions());
    expect(result.current.targetIds).toEqual(['t1', 't2']);

    render(
      <StrictMode>
        <StrokeSection />
      </StrictMode>,
    );
    act(() => {
      fireEvent.click(screen.getByLabelText('Toggle stroke section'));
    });

    expect(getStrokeOf('t1').enabled).toBe(true);
    expect(getStrokeOf('t2').enabled).toBe(true);
  });

  it('color/weight patch updates the layer', () => {
    store().hydrate({
      layoutItems: [layout('layout-1', [textLayer('t1')])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    store().selectLayer('layout-1', 't1', 'text');
    render(
      <StrictMode>
        <StrokeSection />
      </StrictMode>,
    );

    act(() => {
      store().updateTextStroke('layout-1', 't1', { color: '#ff0000', weight: 4 });
    });
    const stroke = getStrokeOf('t1');
    expect(stroke.color).toBe('#ff0000');
    expect(stroke.weight).toBe(4);
  });
});
