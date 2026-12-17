import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MultiSelectToolbar from '@/components/library/MultiSelectToolbar';

describe('MultiSelectToolbar — moveLabel wording', () => {
  it('defaults the move button to "Move to library"', () => {
    render(<MultiSelectToolbar count={2} onClear={vi.fn()} onMove={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Move to library' })).toBeInTheDocument();
  });

  it('uses moveLabel when given', () => {
    render(
      <MultiSelectToolbar
        count={2}
        onClear={vi.fn()}
        onMove={vi.fn()}
        moveLabel='Move to folder'
      />,
    );

    expect(screen.getByRole('button', { name: 'Move to folder' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move to library' })).not.toBeInTheDocument();
  });
});
