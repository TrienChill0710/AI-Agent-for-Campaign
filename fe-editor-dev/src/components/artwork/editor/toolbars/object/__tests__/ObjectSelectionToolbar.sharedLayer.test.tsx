import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ObjectSelectionToolbar from '@/components/artwork/editor/toolbars/object/ObjectSelectionToolbar';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

vi.mock('@/components/artwork/editor/toolbars/shared/FloatingToolbarShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='toolbar-shell'>{children}</div>
  ),
}));

vi.mock('@/hooks/artwork/editor/useFloatingToolbarAnchor', () => ({
  useFloatingToolbarAnchor: () => ({ screenX: 0, screenY: 0 }),
}));

const store = () => useArtworkEditorStore.getState();

const SHARED = { sharedLayerId: 'shared-1', isSharedLayer: true };

function text(id: string, extra: Record<string, unknown> = {}) {
  return {
    ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }),
    id,
    ...extra,
  } as ArtworkTextLayer;
}

function image(id: string, config?: Record<string, unknown>): ArtworkImageLayer {
  return { ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }), id, config };
}

function group(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
    name: 'Group',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 100,
    height: 100,
    naturalWidth: 100,
    naturalHeight: 100,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers,
  };
}

function seed(layers: ArtworkPersistedLayer[]): void {
  store().hydrate({
    layoutItems: [layout({ id: 'board-1', layers })],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
}

const CREATE = 'Create multiple shared layers';
const DETACH = 'Detach multiple shared layers';

function renderToolbar(selectedLayerIds: string[]) {
  const handleShareLayers = vi.fn();
  const handleDetachLayers = vi.fn();
  render(
    <ObjectSelectionToolbar
      selectionBounds={{ x: 0, y: 0, width: 100, height: 100, rotation: 0 }}
      rotation={0}
      isObjectSelection={false}
      canGroupSelection
      canUngroupSelection={false}
      createFromSelection={async () => true}
      groupSelection={() => {}}
      ungroupSelection={() => {}}
      handleDuplicateSelectedLayer={() => {}}
      handleCopySelectedLayer={() => {}}
      handlePasteSelectedLayer={() => {}}
      canPasteLayer={false}
      handleDeleteSelectedLayer={() => {}}
      handleShareLayers={handleShareLayers}
      handleDetachLayers={handleDetachLayers}
      reorderLayer={() => {}}
      activeLayoutId='board-1'
      selectedLayerIds={selectedLayerIds}
      primarySelectedLayerId={selectedLayerIds.at(-1) ?? null}
      toolbarRef={{ current: null }}
    />,
  );
  return { handleShareLayers, handleDetachLayers };
}

beforeEach(() => {
  seed([
    text('a'),
    text('b'),
    image('dyn', { dynamic: true }),
    image('plain'),
    text('shared-a', SHARED),
    text('shared-b', SHARED),
    group('grp', [text('nested-a'), text('nested-b')]),
  ]);
});

describe('ObjectSelectionToolbar — shared layer action', () => {
  it('offers to share a multi-selection of unshared root shareable layers', async () => {
    const { handleShareLayers } = renderToolbar(['a', 'dyn', 'b']);

    await userEvent.click(screen.getByRole('button', { name: CREATE }));

    expect(handleShareLayers).toHaveBeenCalledWith(['a', 'dyn', 'b']);
    expect(screen.queryByRole('button', { name: DETACH })).toBeNull();
  });

  it('offers to detach when every selected layer is shared', async () => {
    const { handleDetachLayers } = renderToolbar(['shared-a', 'shared-b']);

    await userEvent.click(screen.getByRole('button', { name: DETACH }));

    expect(handleDetachLayers).toHaveBeenCalledWith(['shared-a', 'shared-b']);
    expect(screen.queryByRole('button', { name: CREATE })).toBeNull();
  });

  it('offers creating shared layers for a mixed shared/unshared selection', async () => {
    const { handleShareLayers } = renderToolbar(['a', 'shared-a']);

    await userEvent.click(screen.getByRole('button', { name: CREATE }));

    expect(handleShareLayers).toHaveBeenCalledWith(['a', 'shared-a']);
    expect(screen.queryByRole('button', { name: DETACH })).toBeNull();
  });

  it.each([
    ['a selection with a plain image', ['a', 'plain']],
    ['layers nested in a group', ['nested-a', 'nested-b']],
    ['a single layer', ['a']],
  ])('shows no shared-layer action for %s', (_label, ids) => {
    renderToolbar(ids);

    expect(screen.getByTestId('toolbar-shell')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: CREATE })).toBeNull();
    expect(screen.queryByRole('button', { name: DETACH })).toBeNull();
  });
});
