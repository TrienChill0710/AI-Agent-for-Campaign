import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MixColorList from '../MixColorList';

vi.mock('@/components/artwork/editor/panels/text/colorPicker/TextColorPickerPanel', () => ({
  default: () => null,
}));

const many = (n: number) =>
  Array.from({ length: n }, (_, i) => `#0000${(i + 16).toString(16).toUpperCase()}`);

describe('MixColorList', () => {
  it('removes a colour, and hides the x on the last remaining one', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <MixColorList colors={['#111111', '#222222']} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove #111111' }));
    expect(onChange).toHaveBeenCalledWith(['#222222']);
    rerender(<MixColorList colors={['#222222']} onChange={onChange} />);
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
  });

  it('collapses to two rows (the + takes a slot) with Show all / Show less', () => {
    render(<MixColorList colors={many(14)} onChange={vi.fn()} />);
    expect(screen.getAllByRole('img')).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: /Show all/ }));
    expect(screen.getAllByRole('img')).toHaveLength(14);
    fireEvent.click(screen.getByRole('button', { name: /Show less/ }));
    expect(screen.getAllByRole('img')).toHaveLength(11);
  });

  it('has no Show all when everything fits, and keeps the add button', () => {
    render(<MixColorList colors={many(11)} onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Show/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add color' })).toBeTruthy();
  });
});
