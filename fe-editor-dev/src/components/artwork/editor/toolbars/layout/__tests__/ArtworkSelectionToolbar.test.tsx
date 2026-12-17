import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import ArtworkSelectionToolbar from '@/components/artwork/editor/toolbars/layout/ArtworkSelectionToolbar';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useLayoutBackgroundPanelStore } from '@/stores/artwork/layoutBackgroundPanelStore';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

vi.mock('@/components/artwork/editor/canvas/ViewportBoundsContext', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/components/artwork/editor/canvas/ViewportBoundsContext')
  >()),
  useViewportBounds: () => ({ getViewportRect: () => null }),
}));

class FakeResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

const editor = () => useArtworkEditorStore.getState();
const panel = () => useLayoutBackgroundPanelStore.getState();
const button = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });

function setup({
  selectedLayoutIds = ['layout-1'],
  background = {} as Partial<ArtworkLayoutBackgroundConfig>,
} = {}) {
  editor().hydrate({
    layoutItems: [
      layout({ id: 'layout-1', background: { ...DEFAULT_LAYOUT_BACKGROUND, ...background } }),
      layout({ id: 'layout-2', xCoordinate: 1000 }),
    ],
    activeLayoutId: selectedLayoutIds[0],
    selectedLayoutIds,
  });
  const handlers = {
    onArrange: vi.fn(),
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
    onRenameLayout: vi.fn(),
  };
  const view = render(<ArtworkSelectionToolbar {...handlers} />);
  return { ...view, ...handlers };
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  useLayoutBackgroundPanelStore.setState({ layoutId: null });
  act(() => editor().exitSharedLayerPick());
});

describe('ArtworkSelectionToolbar', () => {
  it('shows the single-layout toolbar for one selected layout', () => {
    setup();

    expect(button('Background')).toBeInTheDocument();
    expect(button('Rename')).toBeInTheDocument();
    expect(button('Add mask')).toBeInTheDocument();
    expect(queryButton('Arrange layouts')).toBeNull();
  });

  it('shows the arrange toolbar for several selected layouts', () => {
    const { onArrange } = setup({ selectedLayoutIds: ['layout-1', 'layout-2'] });

    expect(queryButton('Background')).toBeNull();
    fireEvent.click(button('Arrange layouts'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Grid' }));

    expect(onArrange).toHaveBeenCalledWith('grid');
  });

  it('hides while a layer is selected', () => {
    const { container } = setup();

    act(() => useArtworkEditorStore.setState({ primarySelectedLayerId: 'layer-1' }));

    expect(container).toBeEmptyDOMElement();
  });

  it('renames and deletes the active layout', () => {
    const { onRenameLayout, onDelete } = setup();

    fireEvent.click(button('Rename'));
    fireEvent.click(button('Delete layout'));

    expect(onRenameLayout).toHaveBeenCalledWith('layout-1');
    expect(onDelete).toHaveBeenCalledWith(['layout-1']);
  });

  it('toggles the background panel for the active layout', () => {
    setup();

    fireEvent.click(button('Background'));
    expect(panel().layoutId).toBe('layout-1');
    expect(button('Background')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(button('Background'));
    expect(panel().layoutId).toBeNull();
    expect(button('Background')).not.toHaveAttribute('aria-pressed');
  });

  it('does not mark Background as pressed for a panel opened on another layout', () => {
    setup();

    act(() => panel().toggle('layout-2'));

    expect(button('Background')).not.toHaveAttribute('aria-pressed');
  });

  it('reflects the layout background in the Background button', () => {
    setup({
      background: {
        mode: 'custom',
        customMode: 'solid',
        customColorHex: '#FF0000',
        customOpacity: 100,
      },
    });
    expect(button('Background').querySelector('span.rounded-full')).toHaveStyle({
      backgroundColor: 'rgb(255, 0, 0)',
    });

    act(() => editor().setLayoutBackground('layout-1', { mode: 'transparent' }));
    expect(button('Background').querySelector('svg mask')).not.toBeNull();
  });

  it('entering shared-layer pick closes the background panel', () => {
    setup();
    fireEvent.click(button('Background'));

    fireEvent.click(button('Create shared layer'));

    expect(panel().layoutId).toBeNull();
    expect(editor().sharedLayerPickLayoutId).toBe('layout-1');
    expect(button('Create shared layer')).toHaveAttribute('aria-pressed', 'true');
  });

  it('clicking "Create shared layer" again leaves pick mode', () => {
    setup();

    fireEvent.click(button('Create shared layer'));
    fireEvent.click(button('Create shared layer'));

    expect(editor().sharedLayerPickLayoutId).toBeNull();
    expect(editor().selectedLayoutIds).toEqual(['layout-1']);
    expect(button('Create shared layer')).not.toHaveAttribute('aria-pressed');
  });

  it('opening Background leaves shared-layer pick', () => {
    setup();
    fireEvent.click(button('Create shared layer'));

    fireEvent.click(button('Background'));

    expect(editor().sharedLayerPickLayoutId).toBeNull();
    expect(panel().layoutId).toBe('layout-1');
  });

  it('stays visible in shared-layer pick even with a layer selected', () => {
    setup();
    fireEvent.click(button('Create shared layer'));

    act(() => useArtworkEditorStore.setState({ primarySelectedLayerId: 'layer-1' }));

    expect(button('Create shared layer')).toBeInTheDocument();
  });

  it('keeps pointer presses on the toolbar away from the canvas', () => {
    const canvasPointerDown = vi.fn();
    editor().hydrate({
      layoutItems: [layout({ id: 'layout-1' })],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    render(
      <div onPointerDown={canvasPointerDown}>
        <ArtworkSelectionToolbar
          onArrange={vi.fn()}
          onDelete={vi.fn()}
          onDuplicate={vi.fn()}
          onRenameLayout={vi.fn()}
        />
      </div>,
    );

    fireEvent.pointerDown(button('Rename'));

    expect(canvasPointerDown).not.toHaveBeenCalled();
  });
});
