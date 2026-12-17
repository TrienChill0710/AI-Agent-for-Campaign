import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WORDSEARCH_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordsearch/templates';
import WordsearchInsertPanel from '../ui/WordsearchInsertPanel';

describe('WordsearchInsertPanel', () => {
  it('adds a default layer from the CTA and a preset from each tile', () => {
    const onAdd = vi.fn();
    render(<WordsearchInsertPanel onAdd={onAdd} onClose={vi.fn()} />);
    expect(screen.getByText('Template')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add word search' }));
    expect(onAdd).toHaveBeenCalledWith();
    for (const t of WORDSEARCH_TEMPLATES) {
      fireEvent.click(screen.getByRole('button', { name: t.name }));
      expect(onAdd).toHaveBeenLastCalledWith(t.id);
    }
  });
});
