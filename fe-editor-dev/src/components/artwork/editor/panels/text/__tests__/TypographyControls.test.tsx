import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import TypographyControls from '@/components/artwork/editor/panels/text/TypographyControls';
import { MIXED } from '@/components/artwork/editor/panels/shared/mixed';

vi.mock('@/components/artwork/editor/panels/text/FontFamilyPicker', () => ({
  default: () => <div />,
}));
vi.mock('@/components/system/Select/Select', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function renderControls(overrides: Partial<React.ComponentProps<typeof TypographyControls>> = {}) {
  const onSizeChange = vi.fn();
  const onLineHeightChange = vi.fn();
  const onLetterSpacingChange = vi.fn();
  render(
    <TypographyControls
      family='Inter'
      weight={600}
      onFamilyChange={vi.fn()}
      onWeightChange={vi.fn()}
      size={12}
      sizeMin={8}
      lineHeight={null}
      letterSpacing={0}
      onSizeChange={onSizeChange}
      onLineHeightChange={onLineHeightChange}
      onLetterSpacingChange={onLetterSpacingChange}
      {...(overrides as object)}
    />,
  );
  return { onSizeChange, onLineHeightChange, onLetterSpacingChange };
}

const inputs = () => screen.getAllByRole('textbox').concat(screen.getAllByRole('spinbutton'));
const sizeInput = () => screen.getByRole('textbox') as HTMLInputElement;
const lineHeightInput = () => screen.getAllByRole('spinbutton')[0] as HTMLInputElement;
const letterSpacingInput = () => screen.getAllByRole('spinbutton')[1] as HTMLInputElement;

describe('TypographyControls — line height', () => {
  it('shows Auto unfocused and the resolved percent while focused, keeping auto on an untouched blur', () => {
    const { onLineHeightChange } = renderControls();
    const input = lineHeightInput();
    expect(input).toHaveAttribute('placeholder', 'Auto');
    expect(input.value).toBe('');
    fireEvent.focus(input);
    expect(input.value).not.toBe('');
    fireEvent.blur(input);
    expect(onLineHeightChange).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('commits a typed percent only on blur', () => {
    const { onLineHeightChange } = renderControls();
    const input = lineHeightInput();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.change(input, { target: { value: '50' } });
    expect(onLineHeightChange).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(onLineHeightChange.mock.calls).toEqual([[50]]);
  });

  it('commits arrow steps immediately, starting from the resolved auto percent', () => {
    const { onLineHeightChange } = renderControls();
    const input = lineHeightInput();
    fireEvent.focus(input);
    const shown = Number(input.value);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onLineHeightChange.mock.calls).toEqual([[shown + 1]]);
  });

  it('returns to auto when a fixed value is cleared', () => {
    const { onLineHeightChange } = renderControls({ lineHeight: 150 });
    const input = lineHeightInput();
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onLineHeightChange).toHaveBeenCalledWith(null);
  });
});

describe('TypographyControls — mixed selection', () => {
  it('does not write any layer when a Mixed field is focused and blurred untouched', () => {
    const { onSizeChange, onLineHeightChange, onLetterSpacingChange } = renderControls({
      size: MIXED,
      lineHeight: MIXED,
      letterSpacing: MIXED,
    });
    for (const input of inputs()) {
      expect(input).toHaveAttribute('placeholder', 'Mixed');
      fireEvent.focus(input);
      fireEvent.blur(input);
    }
    expect(onSizeChange).not.toHaveBeenCalled();
    expect(onLineHeightChange).not.toHaveBeenCalled();
    expect(onLetterSpacingChange).not.toHaveBeenCalled();
  });

  it('still writes a typed value across a Mixed selection', () => {
    const { onLetterSpacingChange } = renderControls({ letterSpacing: MIXED });
    const input = letterSpacingInput();
    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.blur(input);
    expect(onLetterSpacingChange).toHaveBeenCalledWith(10);
  });
});

describe('TypographyControls — font size', () => {
  it('disables the size input in both variants when sizeDisabled is set', () => {
    renderControls({ sizeDisabled: true });
    expect(sizeInput()).toBeDisabled();
  });

  it('disables the size input for the typography variant too', () => {
    renderControls({ variant: 'typography', sizeDisabled: true });
    expect(sizeInput()).toBeDisabled();
  });
});
