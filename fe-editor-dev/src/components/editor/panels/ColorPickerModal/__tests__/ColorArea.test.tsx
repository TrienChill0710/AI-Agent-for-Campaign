import { fireEvent, render } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ColorArea } from '../ColorArea';

type Rgba = { r: number; g: number; b: number; a: number };

vi.mock('react-colorful', () => ({
  RgbaColorPicker: ({ color, onChange }: { color: Rgba; onChange: (c: Rgba) => void }) => {
    useEffect(() => {
      onChange({ ...color, b: color.b + 2 });
    }, [color, onChange]);
    return <div className='react-colorful' data-testid='picker' />;
  },
}));

const rgba = { r: 230, g: 57, b: 70, a: 1 };

describe('ColorArea', () => {
  it('ignores the colour the picker sends back on its own after a prop change', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ColorArea rgba={rgba} onChange={onChange} onColorChange={vi.fn()} />,
    );

    rerender(<ColorArea rgba={{ ...rgba, a: 0.5 }} onChange={onChange} onColorChange={vi.fn()} />);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('passes the colour on while the user presses on the picker', () => {
    const onChange = vi.fn();
    const { getByTestId, rerender } = render(
      <ColorArea rgba={rgba} onChange={onChange} onColorChange={vi.fn()} />,
    );

    fireEvent.pointerDown(getByTestId('picker'));
    rerender(<ColorArea rgba={{ ...rgba, r: 200 }} onChange={onChange} onColorChange={vi.fn()} />);

    expect(onChange).toHaveBeenCalled();
  });
});
