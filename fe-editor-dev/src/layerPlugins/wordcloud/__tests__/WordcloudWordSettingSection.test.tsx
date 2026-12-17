import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerFont, unregisterUserFont } from '@/stores/artwork/fontRegistryStore';
import { DEFAULT_WORDCLOUD_CONFIG } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { WcDensity } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';
import WordcloudWordSettingSection from '../ui/panel/WordcloudWordSettingSection';

type PickerProps = { onChange: (family: string, preferredWeight?: number) => void };
const picker: { props: PickerProps | null } = { props: null };

// The text layers' picker (search, uploaded fonts, "Upload font"): only its pick is driven here.
vi.mock('@/components/artwork/editor/panels/text/FontFamilyPicker', () => ({
  default: (props: PickerProps) => {
    picker.props = props;
    return null;
  },
}));

const UPLOADED = 'Kurlbit Test Upload';

afterEach(() => unregisterUserFont(UPLOADED));

describe('WordcloudWordSettingSection font', () => {
  it('lays the cloud out again with a font the seller uploaded, at its own weight', () => {
    // What the picker's upload registers: a user font with its own faces.
    registerFont({
      family: UPLOADED,
      origin: 'user',
      category: 'display',
      isVariable: false,
      weights: [700],
      faces: [{ weight: 700, url: 'blob:font' }],
    });
    const onChange = vi.fn();
    render(<WordcloudWordSettingSection config={DEFAULT_WORDCLOUD_CONFIG} onChange={onChange} />);

    picker.props?.onChange(UPLOADED);

    // 400 is not one of its faces: the cloud takes the font's own weight.
    expect(onChange).toHaveBeenCalledWith({ font: { family: UPLOADED, weight: 700 } });
  });
});

describe('WordcloudWordSettingSection rows (Figma 16880:67299)', () => {
  it('labels each control and picks density from a dropdown', () => {
    const onChange = vi.fn();
    render(<WordcloudWordSettingSection config={DEFAULT_WORDCLOUD_CONFIG} onChange={onChange} />);
    for (const label of ['Font', 'Min size', 'Max size', 'Max words', 'Density', 'Repeat word']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByRole('textbox', { name: 'Min size' })).toHaveValue('20');

    fireEvent.click(screen.getByRole('button', { name: /Normal/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Dense' }));

    expect(onChange).toHaveBeenCalledWith({ density: WcDensity.DENSE });
  });

  it('a max size below min pulls min down with it', () => {
    const onChange = vi.fn();
    render(<WordcloudWordSettingSection config={DEFAULT_WORDCLOUD_CONFIG} onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Max size' });
    fireEvent.change(field, { target: { value: '10' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledWith({ maxSize: 10, minSize: 10 });
  });
});
