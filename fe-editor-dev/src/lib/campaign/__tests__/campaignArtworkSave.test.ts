import { describe, expect, it } from 'vitest';
import type {
  CampaignArtworkSelection,
  CampaignVariantMapping,
  VariantMockupLinks,
} from '@/types/campaign.types';
import { planArtworkSave } from '../campaignArtworkSave';

const selection = (
  overrides: Partial<CampaignArtworkSelection> = {},
): CampaignArtworkSelection => ({
  artwork: { id: '7', title: 'Art' },
  artworkPages: [],
  mockups: [
    { id: '136', title: 'Front' },
    { id: '137', title: 'Back' },
  ],
  pageIds: { 'mockup-136': 3 },
  transforms: {
    'mockup-136': { x: 10, y: 20, width: 300, height: 200, rotation: 0, scaleX: 1, scaleY: 1 },
  },
  sharedRatio: null,
  lockAspectRatio: true,
  ...overrides,
});

const links: VariantMockupLinks = { 'variant-1': '136', 'variant-2': '137' };
const mappings: CampaignVariantMapping[] = [
  { productGid: 'product-1', variantGid: 'variant-1', mockupId: '136' },
  { productGid: 'product-1', variantGid: 'variant-2', mockupId: '137' },
];

describe('planArtworkSave', () => {
  it('saves nothing when Done is pressed without a change', () => {
    const plan = planArtworkSave({
      current: selection(),
      next: selection({ artwork: { id: '7', title: 'Art', thumbnail: 'https://cdn/art.png' } }),
      links,
      mappings,
      hasProducts: true,
    });

    expect(plan.steps).toEqual([]);
  });

  it('saves only Step 1 when Step 2 has no products yet', () => {
    const plan = planArtworkSave({
      current: null,
      next: selection(),
      links: {},
      mappings: [],
      hasProducts: false,
    });

    expect(plan.steps).toEqual(['artwork']);
  });

  it('sends Step 2 with Step 1 once products are linked, so the server keeps the mappings', () => {
    const moved = selection({
      transforms: {
        'mockup-136': { x: 12, y: 20, width: 300, height: 200, rotation: 0, scaleX: 1, scaleY: 1 },
      },
    });

    const plan = planArtworkSave({
      current: selection(),
      next: moved,
      links,
      mappings,
      hasProducts: true,
    });

    expect(plan.steps).toEqual(['artwork', 'products']);
    expect(plan.mappings).toBe(mappings);
    expect(plan.links).toBe(links);
  });

  it('drops the links to a removed mockup and sends the rest with Step 1', () => {
    const plan = planArtworkSave({
      current: selection(),
      next: selection({ mockups: [{ id: '136', title: 'Front' }] }),
      links,
      mappings,
      hasProducts: true,
    });

    expect(plan.steps).toEqual(['artwork', 'products']);
    expect(plan.links).toEqual({ 'variant-1': '136' });
    expect(plan.mappings.map((mapping) => mapping.variantGid)).toEqual(['variant-1']);
  });

  it('saves when the artwork, the mockup order or the aspect lock changes', () => {
    const changes: Partial<CampaignArtworkSelection>[] = [
      { artwork: { id: '8', title: 'Other' } },
      { mockups: [...selection().mockups].reverse() },
      { lockAspectRatio: false },
    ];

    for (const change of changes) {
      const plan = planArtworkSave({
        current: selection(),
        next: selection(change),
        links,
        mappings,
        hasProducts: true,
      });
      expect(plan.steps).toContain('artwork');
    }
  });
});
