import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import SwatchPreviewField from '../fields/SwatchPreviewField';

const style: CampaignOption = {
  id: 'set-2',
  type: 'image_vector_swatch',
  label: 'Star Map Style',
  origin: 'personalize',
  sourceElementId: '251',
  sourceBinding: { kind: 'ARTWORK_LAYER', artworkId: 150, facet: 'STAR_MAP_STYLE' },
  settings: {
    ...createOptionSettings('image_vector_swatch'),
    values: [
      { id: 'item-dark', label: 'Dark', value: 'dark', hidden: false },
      { id: 'item-photo', label: 'Photo', value: 'photo', thumbnail: '/photo.png', hidden: false },
    ],
    externalSettings: {
      swatches: [
        { value: 'dark', label: 'Dark', color: '#000000' },
        { value: 'photo', label: 'Photo', image: '/photo.png' },
      ],
    },
  },
};

describe('SwatchPreviewField', () => {
  it('fills a swatch without a picture with the colour the option keeps for it', () => {
    render(
      <SwatchPreviewField
        option={style}
        value={{ text: '', valueId: null, upload: null }}
        isActive={false}
        onChange={vi.fn()}
      />,
    );
    const colors = screen.getAllByTestId('swatch-color');
    expect(colors).toHaveLength(1);
    expect(colors[0].style.backgroundColor).toBe('rgb(0, 0, 0)');
  });
});
