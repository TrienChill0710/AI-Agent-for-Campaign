import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GridSizeMatrix from '../ui/panel/GridSizeMatrix';
import { at, stubMatrixBox } from './gridMatrixTestUtils';

const MAX = 8;
const onPick = vi.fn();
const setup = () =>
  render(<GridSizeMatrix columns={6} rows={6} maxCols={MAX} maxRows={MAX} onPick={onPick} />);
const matrix = () => screen.getByRole('toolbar', { name: 'Choose grid' });
const region = (name: string) =>
  matrix().querySelector<HTMLElement>(`[data-region="${name}"]`)?.style ?? null;
const pct = (n: number) => `${(n / MAX) * 100}%`;

describe('GridSizeMatrix', () => {
  beforeEach(() => stubMatrixBox());
  afterEach(() => {
    vi.restoreAllMocks();
    onPick.mockReset();
  });

  it('shows the current size when not hovering', () => {
    setup();
    expect(region('selected')?.width).toBe(pct(6));
    expect(region('adding')).toBeNull();
    expect(region('removing')).toBeNull();
  });

  it('marks the grown area as adding', () => {
    setup();
    fireEvent.pointerMove(matrix(), at(MAX, 8, 6));
    expect(region('selected')?.width).toBe(pct(6));
    expect(region('adding')?.width).toBe(pct(8));
    expect(screen.getByRole('tooltip').textContent).toBe('8 × 6');
  });

  it('marks the shrunk area as removing and keeps the overlap selected', () => {
    setup();
    fireEvent.pointerMove(matrix(), at(MAX, 5, 4));
    expect(region('selected')?.width).toBe(pct(5));
    expect(region('selected')?.height).toBe(pct(4));
    expect(region('removing')?.width).toBe(pct(6));
  });

  it('never previews or picks below the engine minimum', () => {
    setup();
    fireEvent.pointerMove(matrix(), at(MAX, 1, 2));
    expect(screen.getByRole('tooltip').textContent).toBe('4 × 4');
    fireEvent.click(matrix(), at(MAX, 1, 2));
    expect(onPick).toHaveBeenCalledWith(4, 4);
  });

  it('tooltip follows the pointer and disappears on leave', () => {
    setup();
    fireEvent.pointerMove(matrix(), { clientX: 137, clientY: 121 });
    const tip = screen.getByRole('tooltip');
    expect(tip.style.left).toBe('137px');
    expect(tip.style.top).toBe('121px');
    fireEvent.pointerLeave(matrix());
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('keeps arrow keys and Enter inside the matrix so the layer is not nudged', () => {
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <GridSizeMatrix columns={6} rows={6} maxCols={MAX} maxRows={MAX} onPick={onPick} />
      </div>,
    );
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      fireEvent.keyDown(matrix(), { key });
    }
    fireEvent.keyDown(matrix(), { key: 'Enter' });
    expect(outer).not.toHaveBeenCalled();
    expect(onPick).toHaveBeenCalledTimes(1);
    // other keys (Tab to leave the matrix) still bubble
    fireEvent.keyDown(matrix(), { key: 'Tab' });
    expect(outer).toHaveBeenCalledTimes(1);
  });
});
