import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import VectorLayerToolbarRenderer from '@/components/artwork/editor/toolbars/vector/VectorLayerToolbarRenderer';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { success: vi.fn(), danger: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '42' }),
}));

function renderWithQuery(ui: ReactElement): RenderResult {
  const queryClient = new QueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

// The toolbar shell needs viewport/camera context this test doesn't set up, and
// isn't what this bug is about: whether the renderer reaches render output at
// all when the layer is locked or hidden. Stand in with a marker.
vi.mock('@/components/artwork/editor/toolbars/shared/FloatingToolbarShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='toolbar-shell'>{children}</div>
  ),
}));
vi.mock('@/components/artwork/editor/toolbars/shared/PlaceholderToolbar', () => ({
  default: () => <div data-testid='placeholder-toolbar' />,
}));
vi.mock('@/components/artwork/editor/toolbars/shared/DynamicLayerToolbar', () => ({
  default: () => <div data-testid='dynamic-toolbar' />,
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

const store = () => useArtworkEditorStore.getState();

const noop = () => {};
const baseProps = {
  kind: 'placeholder' as const,
  activeLayoutId: 'layout-1',
  anchor: { screenX: 0, screenY: 0 },
  placeholderToolbarRef: { current: null },
  dynamicToolbarRef: { current: null },
  onDelete: noop,
  onCopy: noop,
  onPaste: noop,
  canPaste: false,
  onDuplicate: noop,
  reorderLayer: noop,
};

beforeEach(() => {
  store().hydrate({ layoutItems: [], activeLayoutId: '', selectedLayoutIds: [] });
  useArtworkEditorStore.setState({ selectedLayers: [], primarySelectedLayerId: null });
});

describe('VectorLayerToolbarRenderer — lock and hide', () => {
  it('keeps the toolbar for a locked vector layer', () => {
    const vectorLayer = {
      ...createDefaultArtworkVectorLayer({ x: 0, y: 0, zCoordinate: 1 }),
      locked: true,
    };
    store().hydrate({
      layoutItems: [layout('layout-1', [vectorLayer])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });

    const { container } = renderWithQuery(
      <VectorLayerToolbarRenderer
        {...baseProps}
        selectedLayer={vectorLayer}
        primarySelectedLayerId={vectorLayer.id}
      />,
    );

    expect(container.firstChild).not.toBeNull();
  });

  it('renders nothing for a hidden vector layer', () => {
    const vectorLayer = {
      ...createDefaultArtworkVectorLayer({ x: 0, y: 0, zCoordinate: 1 }),
      hidden: true,
    };
    store().hydrate({
      layoutItems: [layout('layout-1', [vectorLayer])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });

    const { container } = renderWithQuery(
      <VectorLayerToolbarRenderer
        {...baseProps}
        selectedLayer={vectorLayer}
        primarySelectedLayerId={vectorLayer.id}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders the toolbar for an unlocked, visible vector layer', () => {
    const vectorLayer = createDefaultArtworkVectorLayer({ x: 0, y: 0, zCoordinate: 1 });
    store().hydrate({
      layoutItems: [layout('layout-1', [vectorLayer])],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });

    const { getByTestId } = renderWithQuery(
      <VectorLayerToolbarRenderer
        {...baseProps}
        selectedLayer={vectorLayer}
        primarySelectedLayerId={vectorLayer.id}
      />,
    );

    expect(getByTestId('toolbar-shell')).toBeInTheDocument();
    expect(getByTestId('placeholder-toolbar')).toBeInTheDocument();
  });
});
