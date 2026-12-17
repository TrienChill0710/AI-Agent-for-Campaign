import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ArtworkGrid from '@/components/artwork/listing/ArtworkGrid';
import type { ArtworkItem } from '@/types/artwork.types';

function aProject(id: number, name: string): ArtworkItem {
  return {
    id,
    shopId: 1,
    type: 'ARTWORK',
    name,
    thumbnail: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

const baseCollection = {
  currentFolderExists: false,
  moveFolderOptions: [],
  projectCountsByFolderId: {},
  getItemTitle: (item: ArtworkItem) => item.name,
};

const baseSelection = {
  selectedIds: new Set<string>(),
  openMenuId: null,
  handleSelectToggle: vi.fn(),
  handleCardClick: vi.fn(),
  movePerCard: vi.fn(),
  handleContextAction: vi.fn(),
  handleMenuOpenChange: vi.fn(),
  openCreateFolderModal: vi.fn(),
};

const baseRename = {
  renamingId: null,
  getCardRename: () => undefined,
};

describe('ArtworkGrid — back to top (V10)', () => {
  it('uses the z-10 elevation token, not the old z-40/shadow-md (design:check)', () => {
    // 41 items so the >40 back-to-top threshold is crossed, and a scroll
    // container whose bounding rect makes the trigger item visible.
    const items = Array.from({ length: 45 }, (_, i) => aProject(i + 1, `Poster ${i + 1}`));
    const scrollContainerRef = { current: document.createElement('div') };
    vi.spyOn(scrollContainerRef.current, 'getBoundingClientRect').mockReturnValue({
      bottom: 1000,
    } as DOMRect);

    render(
      <ArtworkGrid
        items={items}
        collection={baseCollection}
        selection={baseSelection}
        rename={baseRename}
        scrollContainerRef={scrollContainerRef}
      />,
    );

    const backToTop = screen.getByRole('button', { name: 'Back to top' });
    expect(backToTop.className).toContain('z-10');
    expect(backToTop.className).not.toContain('z-40');
    expect(backToTop.className).not.toContain('shadow-md');
  });
});
