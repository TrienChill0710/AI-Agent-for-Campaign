import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSyncExternalStore } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useCollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';

function Grid({ onFiles }: { onFiles: (files: File[], collectionId: number | null) => void }) {
  const { bind, subscribe, getTarget } = useCollectionFileDrop(onFiles, 'Clipart Library');
  const target = useSyncExternalStore(subscribe, getTarget, () => null);
  return (
    <div>
      <div data-testid='grid' {...bind}>
        <div data-testid='card' data-drop-collection={7} data-drop-name='Tees'>
          <span data-testid='card-name'>Tees</span>
        </div>
        <div data-testid='gap' />
      </div>
      <output data-testid='target'>
        {target ? `${target.collectionId ?? 'grid'}|${target.name}` : 'none'}
      </output>
    </div>
  );
}

const file = new File(['x'], 'cat.png', { type: 'image/png' });
const filesDrag = { types: ['Files'], files: [file], items: [] };

describe('useCollectionFileDrop', () => {
  it('targets the card under the cursor and marks it', () => {
    render(<Grid onFiles={vi.fn()} />);

    fireEvent.dragOver(screen.getByTestId('card-name'), { dataTransfer: filesDrag });

    expect(screen.getByTestId('target')).toHaveTextContent('7|Tees');
    expect(screen.getByTestId('card')).toHaveAttribute('data-drop-over');
  });

  it('targets the library over the empty grid and unmarks the card', () => {
    render(<Grid onFiles={vi.fn()} />);

    fireEvent.dragOver(screen.getByTestId('card'), { dataTransfer: filesDrag });
    fireEvent.dragOver(screen.getByTestId('gap'), { dataTransfer: filesDrag });

    expect(screen.getByTestId('target')).toHaveTextContent('grid|Clipart Library');
    expect(screen.getByTestId('card')).not.toHaveAttribute('data-drop-over');
  });

  it('ignores drags that carry no files', () => {
    render(<Grid onFiles={vi.fn()} />);

    fireEvent.dragOver(screen.getByTestId('card'), { dataTransfer: { types: ['text/plain'] } });

    expect(screen.getByTestId('target')).toHaveTextContent('none');
  });

  it('hands the dropped files and the card to the upload, then clears', async () => {
    const onFiles = vi.fn();
    render(<Grid onFiles={onFiles} />);

    fireEvent.drop(screen.getByTestId('card-name'), { dataTransfer: filesDrag });

    await waitFor(() => expect(onFiles).toHaveBeenCalledWith([file], 7, 'Tees'));
    expect(screen.getByTestId('target')).toHaveTextContent('none');
  });

  it('tints the grid only while its own target is hovered', () => {
    render(<Grid onFiles={vi.fn()} />);

    fireEvent.dragOver(screen.getByTestId('gap'), { dataTransfer: filesDrag });
    expect(screen.getByTestId('grid')).toHaveAttribute('data-drop-grid');

    fireEvent.dragOver(screen.getByTestId('card'), { dataTransfer: filesDrag });
    expect(screen.getByTestId('grid')).not.toHaveAttribute('data-drop-grid');
  });

  it('drops on the empty grid for the library', async () => {
    const onFiles = vi.fn();
    render(<Grid onFiles={onFiles} />);

    fireEvent.drop(screen.getByTestId('gap'), { dataTransfer: filesDrag });

    await waitFor(() => expect(onFiles).toHaveBeenCalledWith([file], null, undefined));
  });

  it('clears when the drag leaves the grid', () => {
    render(<Grid onFiles={vi.fn()} />);

    fireEvent.dragOver(screen.getByTestId('gap'), { dataTransfer: filesDrag });
    fireEvent.dragLeave(screen.getByTestId('grid'), { relatedTarget: document.body });

    expect(screen.getByTestId('target')).toHaveTextContent('none');
  });
});
