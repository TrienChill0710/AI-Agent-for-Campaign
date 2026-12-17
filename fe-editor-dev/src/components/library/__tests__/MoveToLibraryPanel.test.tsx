import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MoveToLibraryPanel, { type MoveTarget } from '@/components/library/MoveToLibraryPanel';

const targets: MoveTarget[] = [{ id: 1, name: 'Summer pack' }];

describe('MoveToLibraryPanel — "Add new" entry', () => {
  it('has no "Add new" entry unless onAddLibrary is given', () => {
    render(
      <MoveToLibraryPanel
        targets={targets}
        selectedId={null}
        onSelect={vi.fn()}
        onClose={vi.fn()}
        isFloating
      />,
    );

    expect(screen.queryByRole('button', { name: /^Add new/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move to library' })).toBeInTheDocument();
  });

  it('names the entry after the scope and runs onAddLibrary', async () => {
    const onAddLibrary = vi.fn();
    render(
      <MoveToLibraryPanel
        scope='folder'
        targets={targets}
        selectedId={null}
        onSelect={vi.fn()}
        onClose={vi.fn()}
        onAddLibrary={onAddLibrary}
        isFloating
      />,
    );

    const { default: userEvent } = await import('@testing-library/user-event');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Add new folder' }));

    expect(onAddLibrary).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Move to Folder')).toHaveLength(2); // title + submit button
    expect(screen.getByPlaceholderText('Search folder...')).toBeInTheDocument();
  });

  it("shows the scope's empty copy when there is nothing to move into", () => {
    render(
      <MoveToLibraryPanel
        scope='folder'
        targets={[]}
        selectedId={null}
        onSelect={vi.fn()}
        onClose={vi.fn()}
        onAddLibrary={vi.fn()}
        isFloating
      />,
    );

    expect(screen.getByText('No folder yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add new folder' })).toBeInTheDocument();
  });

  it('disables the move button when the search hides the selected target', async () => {
    render(
      <MoveToLibraryPanel
        targets={targets}
        selectedId={1}
        onSelect={vi.fn()}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        isFloating
      />,
    );
    const move = screen.getByRole('button', { name: 'Move to library' });
    expect(move).not.toBeDisabled();

    const { default: userEvent } = await import('@testing-library/user-event');
    await userEvent.setup().type(screen.getByPlaceholderText('Search library...'), 'zzz');

    expect(screen.getByText('No results found')).toBeInTheDocument();
    expect(move).toBeDisabled();
  });
});
