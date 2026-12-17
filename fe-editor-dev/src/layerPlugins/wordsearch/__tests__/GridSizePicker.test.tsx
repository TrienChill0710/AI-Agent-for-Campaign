import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_GRID_SIZE } from '@makeit-pod/core/artwork/layers/wordsearch/engine/limits';
import GridSizePicker from '../ui/panel/GridSizePicker';
import { at, stubMatrixBox } from './gridMatrixTestUtils';

const setup = (columns = 10, rows = 10) => {
  const onApply = vi.fn();
  render(
    <GridSizePicker
      columns={columns}
      rows={rows}
      maxCols={MAX_GRID_SIZE}
      maxRows={MAX_GRID_SIZE}
      onApply={onApply}
    />,
  );
  return onApply;
};
const matrix = () => screen.getByRole('toolbar', { name: 'Choose grid' });

describe('GridSizePicker', () => {
  beforeEach(() => stubMatrixBox());
  afterEach(() => vi.restoreAllMocks());

  it('applies a matrix cell immediately, up to 25 × 25', () => {
    expect(MAX_GRID_SIZE).toBe(25);
    const onApply = setup();
    fireEvent.click(matrix(), at(MAX_GRID_SIZE, 8, 8));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(8, 8);
    fireEvent.click(matrix(), at(MAX_GRID_SIZE, 25, 25));
    expect(onApply).toHaveBeenLastCalledWith(25, 25);
  });

  it('shows the C × R tooltip while hovering a cell', () => {
    setup();
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.pointerMove(matrix(), at(MAX_GRID_SIZE, 6, 6));
    expect(screen.getByRole('tooltip').textContent).toBe('6 × 6');
  });

  it('moves the preview with arrow keys and applies with Enter', () => {
    const onApply = setup(10, 8);
    const matrix = screen.getByRole('toolbar', { name: 'Choose grid' });
    fireEvent.keyDown(matrix, { key: 'ArrowLeft' });
    fireEvent.keyDown(matrix, { key: 'ArrowUp' });
    fireEvent.keyDown(matrix, { key: 'Enter' });
    expect(onApply).toHaveBeenCalledWith(9, 7);
  });

  it('shows "Add grid" only once a field differs, and applies the typed size', () => {
    const onApply = setup();
    expect(screen.queryByRole('button', { name: 'Add grid' })).toBeNull();
    const column = screen.getByLabelText('Column');
    fireEvent.change(column, { target: { value: '12' } });
    fireEvent.blur(column);
    fireEvent.click(screen.getByRole('button', { name: 'Add grid' }));
    expect(onApply).toHaveBeenCalledWith(12, 10);
  });
});
