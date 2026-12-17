import { describe, expect, it } from 'vitest';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import {
  decodeStarMapSearchValue,
  encodeStarMapSearchValue,
  isStarMapSearchOption,
  starMapSearchDefaultsOf,
} from '@/lib/campaign/starMapSearchValue';

const HANOI = { id: 'hn', name: 'Hanoi', lat: 21.03, lng: 105.85 };

const withSettings = (
  externalSettings: Record<string, unknown>,
): Pick<CampaignOption, 'settings'> => ({
  settings: { ...createOptionSettings('text_input'), externalSettings },
});

describe('star map search value', () => {
  it('tells a star map search option by the type be-editor gave it', () => {
    expect(isStarMapSearchOption({ unmappedApiType: 'STAR_MAP_SEARCH' })).toBe(true);
    expect(isStarMapSearchOption({ unmappedApiType: 'DATE_PICKER' })).toBe(false);
    expect(isStarMapSearchOption({})).toBe(false);
  });

  it('reads the seller day and place from the option settings', () => {
    expect(starMapSearchDefaultsOf(withSettings({ date: '2025-06-01', location: HANOI }))).toEqual({
      date: '2025-06-01',
      location: HANOI,
    });
    expect(
      starMapSearchDefaultsOf(withSettings({ date: 'June 1', location: { name: '' } })),
    ).toEqual({ date: null, location: null });
  });

  it('writes the value as the storefront does and reads it back', () => {
    const text = encodeStarMapSearchValue({ date: '2025-06-01', location: HANOI });
    expect(JSON.parse(text)).toEqual({ date: '2025-06-01', location: HANOI });
    expect(decodeStarMapSearchValue(text)).toEqual({ date: '2025-06-01', location: HANOI });
  });

  it('names a place without an id by its coordinates', () => {
    const text = JSON.stringify({
      date: null,
      location: { name: 'Hanoi', lat: 21.03, lng: 105.85 },
    });
    expect(decodeStarMapSearchValue(text)?.location?.id).toBe('21.03,105.85');
  });

  it('reads nothing from an empty, broken or valueless text', () => {
    expect(decodeStarMapSearchValue('')).toBeNull();
    expect(decodeStarMapSearchValue('{not json')).toBeNull();
    expect(decodeStarMapSearchValue('"2025-06-01"')).toBeNull();
    expect(decodeStarMapSearchValue('{"date":"tomorrow","location":null}')).toBeNull();
  });
});
