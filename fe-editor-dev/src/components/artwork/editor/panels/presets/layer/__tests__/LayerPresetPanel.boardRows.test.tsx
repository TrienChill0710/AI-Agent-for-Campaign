import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import LayerPresetPanel from '@/components/artwork/editor/panels/presets/layer/LayerPresetPanel';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
  useParams: () => ({ id: '42' }),
}));

function board(id: string, name: string, over: Partial<ArtworkLayoutItem> = {}): ArtworkLayoutItem {
  return {
    id,
    name,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [],
    ...over,
  };
}

const store = () => useArtworkEditorStore.getState();

beforeEach(() => {
  store().hydrate({ layoutItems: [], activeLayoutId: '', selectedLayoutIds: [] });
  useArtworkEditorStore.setState({ selectedLayers: [], primarySelectedLayerId: null });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LayerPresetPanel — board rows always visible (US: hidden board must stay reusable)', () => {
  it('renders the board row when the board has zero layers — no "No layers yet"', () => {
    store().hydrate({
      layoutItems: [board('layout-1', 'Layout #1')],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });

    render(<LayerPresetPanel onClose={() => {}} />);

    expect(screen.getByText('Layout #1')).toBeTruthy();
    expect(screen.queryByText('No layers yet')).toBeNull();
  });

  it('keeps the board row even when the board is hidden (eye toggle must stay reachable)', () => {
    store().hydrate({
      layoutItems: [board('layout-hidden', 'Layout #1', { hidden: true })],
      activeLayoutId: 'layout-hidden',
      selectedLayoutIds: ['layout-hidden'],
    });

    render(<LayerPresetPanel onClose={() => {}} />);

    expect(screen.getByText('Layout #1')).toBeTruthy();
    expect(screen.queryByText('No layers yet')).toBeNull();
  });

  it('shows "No layers yet" only when there are no boards and no layers at all', () => {
    render(<LayerPresetPanel onClose={() => {}} />);

    expect(screen.getByText('No layers yet')).toBeTruthy();
  });
});
