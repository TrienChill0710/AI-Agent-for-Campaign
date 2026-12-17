import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import TextBoxOptions from '@/components/artwork/editor/panels/text/TextBoxOptions';
import { MIXED } from '@/components/artwork/editor/panels/shared/mixed';

function renderOptions(overrides: Partial<React.ComponentProps<typeof TextBoxOptions>> = {}) {
  const onMinSizeChange = vi.fn();
  const onMaxSizeChange = vi.fn();
  render(
    <TextBoxOptions
      scaleText
      minSize={undefined}
      maxSize={undefined}
      onScaleTextChange={vi.fn()}
      onMinSizeChange={onMinSizeChange}
      onMaxSizeChange={onMaxSizeChange}
      {...overrides}
    />,
  );
  return { onMinSizeChange, onMaxSizeChange };
}

describe('TextBoxOptions — optional min/max size', () => {
  it('shows Auto placeholders when no bounds are set', () => {
    renderOptions();
    expect(screen.getByLabelText('Min size')).toHaveAttribute('placeholder', 'Auto');
    expect(screen.getByLabelText('Max size')).toHaveAttribute('placeholder', 'Auto');
  });

  it('does not write when an already empty field is blurred', () => {
    const { onMinSizeChange, onMaxSizeChange } = renderOptions();
    fireEvent.blur(screen.getByLabelText('Min size'));
    fireEvent.blur(screen.getByLabelText('Max size'));
    expect(onMinSizeChange).not.toHaveBeenCalled();
    expect(onMaxSizeChange).not.toHaveBeenCalled();
  });

  it('clears a set bound when the field is emptied', () => {
    const { onMaxSizeChange } = renderOptions({ maxSize: 12 });
    const input = screen.getByLabelText('Max size');
    expect(input).toHaveValue('12');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onMaxSizeChange).toHaveBeenCalledWith(undefined);
  });

  it('commits a typed bound', () => {
    const { onMinSizeChange } = renderOptions();
    const input = screen.getByLabelText('Min size');
    fireEvent.change(input, { target: { value: '20' } });
    fireEvent.blur(input);
    expect(onMinSizeChange).toHaveBeenLastCalledWith(20);
  });

  it('shows Mixed and keeps it on blur for multi-selection', () => {
    const { onMinSizeChange } = renderOptions({ minSize: MIXED });
    const input = screen.getByLabelText('Min size');
    expect(input).toHaveAttribute('placeholder', 'Mixed');
    fireEvent.blur(input);
    expect(onMinSizeChange).not.toHaveBeenCalled();
  });
});
