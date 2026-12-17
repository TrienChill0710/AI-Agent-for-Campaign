import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ArtworkLeftToolPanels from '@/components/artwork/editor/shell/leftPanel/ArtworkLeftToolPanels';

const stub = vi.hoisted(() => (testId: string) => ({
  default: () => <div data-testid={testId} />,
}));

vi.mock('@/components/artwork/editor/panels/presets/element/ElementPresetPanel', () =>
  stub('element-panel'),
);
vi.mock('@/components/artwork/editor/panels/presets/image/ImagePresetPanel', () =>
  stub('image-panel'),
);
vi.mock('@/components/artwork/editor/panels/presets/vector', () => stub('vector-panel'));
vi.mock('@/components/artwork/editor/panels/presets/color/ColorChooserPanel', () =>
  stub('color-panel'),
);
vi.mock('@/components/artwork/editor/panels/presets/text/TextPresetPanel', () =>
  stub('text-panel'),
);
vi.mock('@/components/artwork/editor/panels/presets/object/ArtworkObjectPanel', () =>
  stub('object-panel'),
);
vi.mock('@/components/artwork/editor/panels/presets/layer/LayerPresetPanel', () =>
  stub('layer-panel'),
);
vi.mock('@/components/artwork/editor/panels/presets/sharedLayer/CreateSharedLayerPanel', () => ({
  default: ({
    layoutId,
    onClose,
    onCreate,
  }: {
    layoutId: string;
    onClose: () => void;
    onCreate: (ids: string[]) => void;
  }) => (
    <section data-testid='shared-layer-panel' data-layout-id={layoutId}>
      <button type='button' onClick={onClose}>
        close
      </button>
      <button type='button' onClick={() => onCreate(['a', 'b'])}>
        create
      </button>
    </section>
  ),
}));

const noopHook = vi.hoisted(() => () => new Proxy({}, { get: () => () => {} }));
vi.mock('@/hooks/artwork/editor/useArtworkTextInsertion', () => ({
  useArtworkTextInsertion: noopHook,
}));
vi.mock('@/hooks/artwork/editor/useImagePresetPlacement', () => ({
  useImagePresetPlacement: noopHook,
}));
vi.mock('@/hooks/artwork/editor/useVectorPresetPlacement', () => ({
  useVectorPresetPlacement: noopHook,
}));
vi.mock('@/hooks/artwork/editor/useArtworkElementPlacement', () => ({
  useArtworkElementPlacement: noopHook,
}));

function renderPanels(props: Partial<React.ComponentProps<typeof ArtworkLeftToolPanels>> = {}) {
  const onExitSharedLayerPick = vi.fn();
  const onCreateSharedLayers = vi.fn();
  render(
    <ArtworkLeftToolPanels
      activePanel='text'
      onClosePanel={() => {}}
      sharedLayerPickLayoutId={null}
      onExitSharedLayerPick={onExitSharedLayerPick}
      onCreateSharedLayers={onCreateSharedLayers}
      onManageObjects={() => {}}
      onSelectObject={() => {}}
      onObjectPointerDown={() => {}}
      resolveInsertTargetBoard={() => null}
      viewportSize={{ width: 1440, height: 900 }}
      cancelTextPlacement={() => {}}
      beginTextPlacement={() => {}}
      {...props}
    />,
  );
  return { onExitSharedLayerPick, onCreateSharedLayers };
}

describe('ArtworkLeftToolPanels — shared layer pick mode', () => {
  it('renders the active tool panel outside pick mode', () => {
    renderPanels();

    expect(screen.getByTestId('text-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('shared-layer-panel')).toBeNull();
  });

  it('replaces the tool panel with the pick panel for the picked layout', async () => {
    const { onExitSharedLayerPick, onCreateSharedLayers } = renderPanels({
      sharedLayerPickLayoutId: 'board-1',
    });

    const panel = screen.getByTestId('shared-layer-panel');
    expect(panel).toHaveAttribute('data-layout-id', 'board-1');
    expect(screen.queryByTestId('text-panel')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(onExitSharedLayerPick).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'create' }));
    expect(onCreateSharedLayers).toHaveBeenCalledWith(['a', 'b'], 'board-1');
  });
});
