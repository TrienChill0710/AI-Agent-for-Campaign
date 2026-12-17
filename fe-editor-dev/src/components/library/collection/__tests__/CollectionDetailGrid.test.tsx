import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CollectionDetailGrid from '@/components/library/collection/CollectionDetailGrid';
import { useClipartStore } from '@/stores/clipartStore';
import type { CollectionRecord } from '@/types/library.types';

const push = vi.fn();
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push }),
}));
vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock('@/components/assets/FirstItemFilesPreview', () => ({ FirstItemFilesFolder: () => null }));
vi.mock('@/hooks/assets/useFirstItemThumbnail', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useCollectionThumbnail: () => undefined,
}));
vi.mock('@/hooks/collection/useChangeCollectionThumbnail', () => ({
  useChangeCollectionThumbnail: () => ({ changeThumbnail: vi.fn(), isSavingThumbnail: false }),
}));

const LEAVES: CollectionRecord = {
  id: 10,
  name: 'Leaves',
  libraryId: 7,
  itemsCount: 3,
  previewItems: [],
  createdAt: '2026-09-21T04:04:27.000Z',
  updatedAt: '2026-09-21T04:04:27.000Z',
};

beforeEach(() => {
  useClipartStore.getState().clearSelection();
});

function renderGrid({ isPanelOpen = false } = {}) {
  const handlers = {
    onViewInfo: vi.fn(),
    onRename: vi.fn(),
    onDuplicate: vi.fn(),
    onDelete: vi.fn(),
    onMove: vi.fn(async () => true),
  };
  render(
    <CollectionDetailGrid
      libraryId='7'
      isPanelOpen={isPanelOpen}
      collections={[LEAVES]}
      moveTargets={[{ id: 11, name: 'Twigs' }]}
      {...handlers}
    />,
  );
  return handlers;
}

const openMenu = () => userEvent.click(screen.getByRole('button', { name: 'Actions for Leaves' }));
const pick = async (label: string) =>
  userEvent.click(await screen.findByRole('menuitem', { name: label }));

describe('clipart collection grid', () => {
  it('links each collection to its page', () => {
    renderGrid();

    expect(screen.getByRole('link', { name: 'Leaves' })).toHaveAttribute(
      'href',
      '/assets/clipart/7/collection/10',
    );
  });

  it('counts the cliparts under the name', () => {
    renderGrid();

    expect(screen.getByText('3 cliparts')).toBeInTheDocument();
  });

  it('offers the six collection actions in the spec order', async () => {
    renderGrid();

    await openMenu();

    const labels = (await screen.findAllByRole('menuitem')).map((item) => item.textContent);
    expect(labels).toEqual([
      'Rename',
      'Duplicate',
      'Move',
      'View information',
      'Change thumbnail',
      'Delete',
    ]);
  });

  it('opens its details in the shared clipart panel', async () => {
    const { onViewInfo } = renderGrid();

    await openMenu();
    await pick('View information');

    expect(useClipartStore.getState().selection).toMatchObject({
      type: 'collection',
      id: 10,
      collectionId: 10,
      libraryId: 7,
    });
    expect(onViewInfo).toHaveBeenCalledTimes(1);
  });

  it('leaves the info panel closed on a click on the preview', async () => {
    const { onViewInfo } = renderGrid();
    const preview = screen.getByRole('link', { name: 'Leaves' }).closest('.group')
      ?.firstElementChild as HTMLElement;

    await userEvent.click(preview);

    expect(useClipartStore.getState().selection).not.toMatchObject({ type: 'collection' });
    expect(onViewInfo).not.toHaveBeenCalled();
  });

  it('opens a collection on a double click while the info panel is open', async () => {
    push.mockClear();
    renderGrid({ isPanelOpen: true });

    await userEvent.dblClick(screen.getByText('Leaves'));

    expect(push).toHaveBeenCalledWith('/assets/clipart/7/collection/10');
  });

  it('hands a rename and a delete back with the collection', async () => {
    const { onRename, onDelete } = renderGrid();

    await openMenu();
    await pick('Rename');
    const field = await screen.findByPlaceholderText('Enter name...');
    await userEvent.clear(field);
    await userEvent.type(field, 'Maple{Enter}');
    expect(onRename).toHaveBeenCalledWith(LEAVES, 'Maple');

    await openMenu();
    await pick('Delete');
    expect(onDelete).toHaveBeenCalledWith(LEAVES);
  });

  it('hands the grid order on a shift-click so a range can be picked', async () => {
    const onToggleSelect = vi.fn();
    const STEMS = { ...LEAVES, id: 12, name: 'Stems' };
    render(
      <CollectionDetailGrid
        libraryId='7'
        isPanelOpen={false}
        collections={[LEAVES, STEMS]}
        moveTargets={[]}
        selectedIds={[10]}
        onToggleSelect={onToggleSelect}
        onViewInfo={vi.fn()}
        onRename={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        onMove={vi.fn(async () => true)}
      />,
    );

    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('checkbox', { name: 'Select Stems' }));
    await user.keyboard('{/Shift}');
    expect(onToggleSelect).toHaveBeenLastCalledWith(12, true, [10, 12]);

    await user.click(screen.getByRole('checkbox', { name: 'Select Stems' }));
    expect(onToggleSelect).toHaveBeenLastCalledWith(12, true, undefined);
  });
});
