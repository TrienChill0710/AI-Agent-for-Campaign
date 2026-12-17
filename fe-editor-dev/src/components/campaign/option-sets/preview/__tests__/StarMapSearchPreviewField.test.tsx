import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import StarMapSearchPreviewField from '../fields/StarMapSearchPreviewField';

const HANOI = { id: 'hn', name: 'Hanoi', lat: 21.03, lng: 105.85 };
const PARIS = { id: 'pa', name: 'Paris', lat: 48.86, lng: 2.35 };

const option: CampaignOption = {
  id: 'set-3',
  type: 'text_input',
  label: 'Date & Location',
  origin: 'personalize',
  sourceElementId: '251',
  sourceBinding: { kind: 'ARTWORK_LAYER', artworkId: 150, facet: 'STAR_MAP_SEARCH' },
  unmappedApiType: 'STAR_MAP_SEARCH',
  settings: {
    ...createOptionSettings('text_input'),
    externalSettings: { date: '2024-03-01', location: HANOI },
  },
};

const renderField = (text: string, onChange = vi.fn()) => {
  render(
    <StarMapSearchPreviewField
      option={option}
      value={{ text, valueId: null, upload: null }}
      isActive={false}
      onChange={onChange}
    />,
  );
  return onChange;
};

describe('StarMapSearchPreviewField', () => {
  it("shows the seller's day and place until the buyer picks one", () => {
    renderField('');
    expect(screen.getByRole('button', { name: 'Date' }).textContent).toBe('03/01/2024');
    expect((screen.getByRole('combobox', { name: 'Location' }) as HTMLInputElement).value).toBe(
      'Hanoi',
    );
  });

  it("shows the buyer's day and place", () => {
    renderField(JSON.stringify({ date: '2025-12-24', location: PARIS }));
    expect(screen.getByRole('button', { name: 'Date' }).textContent).toBe('12/24/2025');
    expect((screen.getByRole('combobox', { name: 'Location' }) as HTMLInputElement).value).toBe(
      'Paris',
    );
  });

  it('sends a picked day with the place shown, as the storefront writes them', () => {
    const onChange = renderField('');
    fireEvent.click(screen.getByRole('button', { name: 'Date' }));
    fireEvent.click(screen.getByRole('button', { name: /March 15, 2024/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(JSON.parse(onChange.mock.calls[0][0].text)).toEqual({
      date: '2024-03-15',
      location: HANOI,
    });
  });
});
