import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WordsearchColorsSection from '../ui/panel/WordsearchColorsSection';

type FieldProps = {
  color: string;
  opacity: number;
  onChange: (patch: { color?: string; opacity?: number }) => void;
};
const fields = vi.hoisted(() => [] as FieldProps[]);

vi.mock('@/components/artwork/editor/panels/shared/SolidColorPickerField', () => ({
  default: (props: FieldProps) => {
    fields.push(props);
    return null;
  },
}));

const background = () => fields[0];

function setup(backgroundColor: string | null, backgroundOpacity?: number) {
  fields.length = 0;
  const onChange = vi.fn();
  render(
    <WordsearchColorsSection
      backgroundColor={backgroundColor}
      backgroundOpacity={backgroundOpacity}
      textColor='#000000'
      onChange={onChange}
    />,
  );
  return onChange;
}

beforeEach(() => {
  fields.length = 0;
});

describe('WordsearchColorsSection background', () => {
  it('shows a stored opacity, 100 when none, 0 when transparent', () => {
    setup('#FFEEDD', 40);
    expect(background().opacity).toBe(40);
    setup('#FFEEDD');
    expect(background().opacity).toBe(100);
    setup(null);
    expect(background().opacity).toBe(0);
  });

  it('keeps a partial opacity instead of snapping back to opaque', () => {
    const onChange = setup('#FFEEDD');
    background().onChange({ opacity: 50 });
    expect(onChange).toHaveBeenCalledWith({ backgroundColor: '#FFEEDD', backgroundOpacity: 50 });
  });

  it('opacity 0 is transparent; a new colour on it is solid again', () => {
    const onChange = setup('#FFEEDD', 60);
    background().onChange({ opacity: 0 });
    expect(onChange).toHaveBeenLastCalledWith({ backgroundColor: null });
    const fromTransparent = setup(null);
    background().onChange({ color: '#112233', opacity: 0 });
    expect(fromTransparent).toHaveBeenLastCalledWith({
      backgroundColor: '#112233',
      backgroundOpacity: 100,
    });
  });
});
