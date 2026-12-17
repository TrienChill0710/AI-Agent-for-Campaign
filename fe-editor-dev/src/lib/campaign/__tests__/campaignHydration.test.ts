import { describe, expect, it } from 'vitest';
import type { CampaignDetailDto, CampaignPlacementResponseDto } from '@/lib/api/types.gen';
import {
  hydrateCampaignLinks,
  hydrateCampaignMappings,
  hydrateCampaignProducts,
  hydrateCampaignSelection,
} from '../campaignHydration';

const placement = (
  overrides: Partial<CampaignPlacementResponseDto> = {},
): CampaignPlacementResponseDto => ({
  id: 1,
  pageId: 3,
  areaKey: 'front',
  printAreaId: 11,
  x: 10,
  y: 20,
  width: 300,
  height: 200,
  rotation: 0,
  lockAspectRatio: false,
  flipHorizontal: false,
  flipVertical: false,
  ...overrides,
});

const detail = (overrides: Partial<CampaignDetailDto> = {}): CampaignDetailDto => ({
  id: 5,
  name: 'Summer drop',
  status: 'DRAFT',
  completedStep: 2,
  artworkId: 7,
  thumbnailMediaId: 99,
  thumbnail: 'https://cdn/campaign-preview.webp',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-02T00:00:00.000Z',
  mockups: [
    {
      campaignMockupId: 1,
      mockupId: 136,
      name: 'Tee front',
      thumbnailUrl: 'https://cdn/mockup-136.png',
      placements: [placement({ flipHorizontal: true })],
    },
  ],
  products: [
    {
      id: 2,
      productGid: 'gid://shopify/Product/2',
      title: 'Hoodie',
      thumbnailUrl: 'https://cdn/product-2.png',
      sortOrder: 1,
      variantMappings: [
        {
          id: 3,
          variantGid: 'gid://shopify/ProductVariant/21',
          campaignMockupId: 1,
          mockupId: 136,
        },
      ],
    },
    {
      id: 1,
      productGid: 'gid://shopify/Product/1',
      title: null,
      thumbnailUrl: null,
      sortOrder: 0,
      variantMappings: [],
    },
  ],
  ...overrides,
});

describe('hydrateCampaignSelection', () => {
  it('returns null when the campaign has no artwork yet', () => {
    expect(hydrateCampaignSelection(detail({ artworkId: null }))).toBeNull();
  });

  it('keys each placement by its mockup and print area', () => {
    const selection = hydrateCampaignSelection(detail());

    expect(selection?.mockups).toEqual([
      {
        id: '136',
        title: 'Tee front',
        thumbnail: 'https://cdn/mockup-136.png',
        source: 'library',
      },
    ]);
    expect(Object.values(selection?.transforms ?? {})).toEqual([
      { x: 10, y: 20, width: 300, height: 200, rotation: 0, scaleX: -1, scaleY: 1 },
    ]);
    expect(selection?.lockAspectRatio).toBe(false);
  });

  it('locks the aspect ratio when no placement says otherwise', () => {
    const selection = hydrateCampaignSelection(detail({ mockups: [] }));

    expect(selection?.lockAspectRatio).toBe(true);
  });

  it('does not use the campaign preview as the artwork image', () => {
    // The campaign thumbnail is a mockup with the artwork on it, not the artwork.
    const selection = hydrateCampaignSelection(detail());

    expect(selection?.artwork).toEqual({ id: '7', title: '', thumbnail: undefined });
  });
});

describe('hydrateCampaignProducts', () => {
  it('lists the products in their saved order', () => {
    expect(hydrateCampaignProducts(detail()).map((product) => product.id)).toEqual([
      'gid://shopify/Product/1',
      'gid://shopify/Product/2',
    ]);
  });
});

describe('hydrateCampaignLinks / hydrateCampaignMappings', () => {
  it('links each mapped variant to its mockup', () => {
    expect(hydrateCampaignLinks(detail())).toEqual({ 'gid://shopify/ProductVariant/21': '136' });
    expect(hydrateCampaignMappings(detail())).toEqual([
      {
        productGid: 'gid://shopify/Product/2',
        variantGid: 'gid://shopify/ProductVariant/21',
        mockupId: '136',
      },
    ]);
  });
});
