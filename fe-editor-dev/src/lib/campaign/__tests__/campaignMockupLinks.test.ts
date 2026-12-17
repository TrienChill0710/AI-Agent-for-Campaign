import { describe, expect, it } from 'vitest';
import type { CampaignVariantMapping, VariantMockupLinks } from '@/types/campaign.types';
import { keepLinksToMockups } from '../campaignMockupLinks';

const links: VariantMockupLinks = { 'variant-1': '136', 'variant-2': '137', 'variant-3': '136' };
const mappings: CampaignVariantMapping[] = [
  { productGid: 'product-1', variantGid: 'variant-1', mockupId: '136' },
  { productGid: 'product-1', variantGid: 'variant-2', mockupId: '137' },
  { productGid: 'product-2', variantGid: 'variant-3', mockupId: '136' },
];

describe('keepLinksToMockups', () => {
  it('drops the links and mappings to a mockup no longer in the campaign', () => {
    const result = keepLinksToMockups([{ id: '136' }], links, mappings);

    expect(result.links).toEqual({ 'variant-1': '136', 'variant-3': '136' });
    expect(result.mappings.map((mapping) => mapping.variantGid)).toEqual([
      'variant-1',
      'variant-3',
    ]);
  });

  it('keeps everything when every linked mockup is still there', () => {
    const result = keepLinksToMockups([{ id: '137' }, { id: '136' }], links, mappings);

    expect(result.links).toBe(links);
    expect(result.mappings).toBe(mappings);
  });

  it('drops every link when the campaign has no mockups', () => {
    const result = keepLinksToMockups([], links, mappings);

    expect(result.links).toEqual({});
    expect(result.mappings).toEqual([]);
  });
});
