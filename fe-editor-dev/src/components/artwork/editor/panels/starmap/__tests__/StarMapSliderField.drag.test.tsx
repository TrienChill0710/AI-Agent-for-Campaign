import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import StarMapSliderField from '../StarMapSliderField';

type SliderProps = {
  value: number;
  onChange: (value: number) => void;
  onChangeEnd: (value: number) => void;
};
const slider: { props: SliderProps | null } = { props: null };

vi.mock('@/components/system/Slider/Slider', () => ({
  default: (props: SliderProps) => {
    slider.props = props;
    return null;
  },
}));

describe('StarMapSliderField drag', () => {
  it('moves the number while dragging and applies the value once, on release', () => {
    const onChange = vi.fn();
    render(<StarMapSliderField label='Complexity' value={30} onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Complexity value' }) as HTMLInputElement;

    act(() => {
      for (const value of [31, 35, 42]) slider.props?.onChange(value);
    });
    expect(field.value).toBe('42');
    expect(slider.props?.value).toBe(42);
    expect(onChange).not.toHaveBeenCalled();

    act(() => slider.props?.onChangeEnd(42));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(42);
  });

  it('applies nothing when a drag ends where it started', () => {
    const onChange = vi.fn();
    render(<StarMapSliderField label='Complexity' value={30} onChange={onChange} />);
    act(() => {
      slider.props?.onChange(40);
      slider.props?.onChangeEnd(30);
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});
