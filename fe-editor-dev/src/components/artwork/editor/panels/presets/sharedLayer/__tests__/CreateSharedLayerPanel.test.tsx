import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateSharedLayerPanel from '@/components/artwork/editor/panels/presets/sharedLayer/CreateSharedLayerPanel';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const PHOTO_THUMBNAIL = 'data:image/png;base64,photo';

vi.mock('@/hooks/artwork/editor/useLayerThumbnail', () => ({
  useLayerThumbnail: (layer: { id?: string } | null | undefined) =>
    layer?.id === 'photo' ? PHOTO_THUMBNAIL : null,
}));

const store = () => useArtworkEditorStore.getState();

function text(id: string, name: string): ArtworkTextLayer {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id, name };
}

function image(id: string, name: string, config?: Record<string, unknown>, src?: string) {
  return {
    ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
    id,
    name,
    config,
    src,
  } as ArtworkImageLayer;
}

function seed(layers: ArtworkPersistedLayer[]): void {
  store().hydrate({
    layoutItems: [layout({ id: 'board-1', layers })],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
  store().enterSharedLayerPick('board-1');
}

function renderPanel() {
  const onClose = vi.fn();
  const onCreate = vi.fn();
  render(<CreateSharedLayerPanel layoutId='board-1' onClose={onClose} onCreate={onCreate} />);
  return { onClose, onCreate };
}

const selectedIds = () => store().selectedLayers.map((layer) => layer.id);
const createButton = () => screen.getByRole('button', { name: 'Create' });

beforeEach(() => {
  seed([
    text('headline', 'Headline'),
    image('photo', 'Photo', { dynamic: true }, 'https://cdn.example.com/photo.png'),
    image('plain', 'Plain image'),
    text('footer', 'Footer'),
  ]);
});

describe('CreateSharedLayerPanel — list', () => {
  it('lists only the shareable root layers with their names', () => {
    renderPanel();

    const rows = screen.getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['Footer', 'Photo', 'Headline']);
    expect(screen.queryByText('Plain image')).toBeNull();
    expect(screen.getByText('0 selected')).toBeInTheDocument();
  });

  it('shows the layer thumbnail when there is one and a type icon otherwise', () => {
    renderPanel();

    const [headlineRow, photoRow] = screen.getAllByRole('listitem');
    expect(photoRow.querySelector('img')).toHaveAttribute('src', PHOTO_THUMBNAIL);
    expect(photoRow.querySelector('svg')).toBeNull();
    expect(headlineRow.querySelector('img')).toBeNull();
    expect(headlineRow.querySelector('svg')).toHaveAttribute('viewBox', '0 0 12 12');
  });

  it('shows the empty state when the layout has no shareable layer', () => {
    seed([image('plain', 'Plain image')]);
    renderPanel();

    expect(screen.getByText('No layer yet')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Create' })).toBeNull();
  });
});

describe('CreateSharedLayerPanel — picking', () => {
  it('toggles a layer in the store selection from its row checkbox', async () => {
    renderPanel();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Headline' }));
    expect(selectedIds()).toEqual(['headline']);
    expect(screen.getByText('1 selected')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Headline' })).toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Headline' }));
    expect(selectedIds()).toEqual([]);
    expect(screen.getByText('0 selected')).toBeInTheDocument();
  });

  it('reflects a selection made on the canvas', () => {
    renderPanel();

    act(() => store().appendLayerSelection('board-1', 'footer', 'text'));

    expect(screen.getByRole('checkbox', { name: 'Footer' })).toBeChecked();
    expect(screen.getByText('1 selected')).toBeInTheDocument();
  });

  it('selects and deselects every candidate from the header checkbox', async () => {
    renderPanel();
    const selectAll = screen.getByRole('checkbox', { name: 'Select all layers' });

    await userEvent.click(selectAll);
    expect(selectedIds()).toEqual(['headline', 'photo', 'footer']);
    expect(screen.getByText('3 selected')).toBeInTheDocument();
    expect(selectAll).toBeChecked();

    await userEvent.click(selectAll);
    expect(selectedIds()).toEqual([]);
    expect(store().activeLayoutId).toBe('board-1');
    expect(store().selectedLayoutIds).toEqual(['board-1']);
  });

  it('shows the header checkbox as indeterminate for a partial pick', async () => {
    renderPanel();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Photo' }));

    expect(screen.getByRole('checkbox', { name: 'Select all layers' })).toBePartiallyChecked();
  });
});

describe('CreateSharedLayerPanel — actions', () => {
  it('enables Create once a layer is picked and reports the picked ids in pick order', async () => {
    const { onCreate } = renderPanel();
    expect(createButton()).toBeDisabled();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Footer' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Headline' }));
    await userEvent.click(createButton());

    expect(onCreate).toHaveBeenCalledWith(['footer', 'headline']);
  });

  it('closes from the header button and from Escape without bubbling the key', async () => {
    const { onClose } = renderPanel();
    const onDocumentKeyDown = vi.fn();
    document.addEventListener('keydown', onDocumentKeyDown);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(screen.getByRole('checkbox', { name: 'Headline' }), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onDocumentKeyDown).not.toHaveBeenCalled();
    document.removeEventListener('keydown', onDocumentKeyDown);
  });
});
