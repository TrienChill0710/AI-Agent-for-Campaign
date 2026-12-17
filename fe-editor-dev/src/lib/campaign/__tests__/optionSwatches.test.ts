import { describe, expect, it } from 'vitest';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { swatchColorOf } from '@/lib/campaign/optionSwatches';

const option = (swatches: unknown): Pick<CampaignOption, 'settings'> => ({
  settings: { ...createOptionSettings('image_vector_swatch'), externalSettings: { swatches } },
});

describe('swatchColorOf', () => {
  const styles = option([
    { value: 'dark', label: 'Dark', color: '#000000' },
    { value: 'photo', label: 'Photo', image: 'photo.png' },
  ]);

  it('finds the colour the option keeps for an item by its value', () => {
    expect(swatchColorOf(styles, { value: 'dark' })).toBe('#000000');
  });

  it('gives none for an item with a picture, an unknown value or no value', () => {
    expect(swatchColorOf(styles, { value: 'photo' })).toBeNull();
    expect(swatchColorOf(styles, { value: 'light' })).toBeNull();
    expect(swatchColorOf(styles, { value: undefined })).toBeNull();
  });

  it('gives none when the option keeps no swatch list', () => {
    expect(swatchColorOf(option('dark'), { value: 'dark' })).toBeNull();
    expect(
      swatchColorOf({ settings: createOptionSettings('image_vector_swatch') }, { value: 'dark' }),
    ).toBeNull();
  });
});
