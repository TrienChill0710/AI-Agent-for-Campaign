import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FontSizeStepper from '@/components/artwork/editor/panels/text/FontSizeStepper';

// Canvas scaling allows sizes up to the core limit (3000); the panel caps typed sizes lower.
describe('FontSizeStepper — a size above max that was not typed', () => {
  function renderAbove(onChange = vi.fn()) {
    render(<FontSizeStepper value={1500} auto={false} min={8} max={1000} onChange={onChange} />);
    return onChange;
  }

  it('steps down by one instead of jumping to max', () => {
    const onChange = renderAbove();
    fireEvent.click(screen.getByRole('button', { name: 'Decrease font size' }));
    expect(onChange).toHaveBeenCalledWith(1499);
  });

  it('disables the increase button', () => {
    renderAbove();
    expect(screen.getByRole('button', { name: 'Increase font size' })).toBeDisabled();
  });

  it('leaves the size alone when the field is blurred without typing', () => {
    const onChange = renderAbove();
    fireEvent.blur(screen.getByLabelText('Font size'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Font size')).toHaveValue('1500');
  });

  it('still caps a typed size at max', () => {
    const onChange = renderAbove();
    const input = screen.getByLabelText('Font size');
    fireEvent.change(input, { target: { value: '2000' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(1000);
  });
});

describe('FontSizeStepper — retyping the shown size', () => {
  it('applies a typed size equal to the rounded one shown', () => {
    const onChange = vi.fn();
    render(<FontSizeStepper value={12.4} auto={false} min={8} max={1000} onChange={onChange} />);
    const input = screen.getByLabelText('Font size');
    // Retyping: the shown "12" is replaced key by key.
    fireEvent.change(input, { target: { value: '1' } });
    fireEvent.change(input, { target: { value: '12' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(12);
  });
});
