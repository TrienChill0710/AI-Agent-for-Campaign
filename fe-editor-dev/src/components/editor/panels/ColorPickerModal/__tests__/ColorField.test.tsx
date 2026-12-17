import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ColorField } from '../ColorField';

const setup = (strictHex = false) => {
  const onHexChange = vi.fn();
  const onOpacityChange = vi.fn();
  render(
    <ColorField
      hex='#CECECE'
      opacity={100}
      onHexChange={onHexChange}
      onOpacityChange={onOpacityChange}
      strictHex={strictHex}
    />,
  );
  return {
    hexInput: screen.getByRole('textbox'),
    opacityInput: screen.getByRole('spinbutton'),
    onHexChange,
    onOpacityChange,
  };
};

describe('ColorField opacity', () => {
  it('drops the leading zero after the field was cleared', () => {
    const { opacityInput, onOpacityChange } = setup();

    fireEvent.change(opacityInput, { target: { value: '' } });
    expect(opacityInput).toHaveValue(null);
    fireEvent.change(opacityInput, { target: { value: '050' } });

    expect(opacityInput).toHaveValue(50);
    expect(onOpacityChange).toHaveBeenLastCalledWith(50);
  });
});

describe('ColorField strictHex', () => {
  it('keeps at most 6 hex digits', () => {
    const { hexInput } = setup(true);

    expect(hexInput).toHaveAttribute('maxLength', '6');
    fireEvent.change(hexInput, { target: { value: 'e63946ff' } });

    expect(hexInput).toHaveValue('E63946');
  });

  it('applies the colour as soon as 6 digits are typed', () => {
    const { hexInput, onHexChange } = setup(true);

    fireEvent.change(hexInput, { target: { value: 'E6394' } });
    expect(onHexChange).not.toHaveBeenCalled();
    fireEvent.change(hexInput, { target: { value: 'E63946' } });

    expect(onHexChange).toHaveBeenCalledWith('#E63946');
  });

  it('reverts a 3-digit code instead of expanding it', () => {
    const { hexInput, onHexChange } = setup(true);

    fireEvent.change(hexInput, { target: { value: 'F0A' } });
    fireEvent.keyDown(hexInput, { key: 'Enter' });

    expect(onHexChange).not.toHaveBeenCalled();
    expect(hexInput).toHaveValue('CECECE');
  });

  it('still expands a 3-digit code without strictHex', () => {
    const { hexInput, onHexChange } = setup();

    fireEvent.change(hexInput, { target: { value: 'F0A' } });
    fireEvent.keyDown(hexInput, { key: 'Enter' });

    expect(onHexChange).toHaveBeenCalledWith('#FF00AA');
  });
});
