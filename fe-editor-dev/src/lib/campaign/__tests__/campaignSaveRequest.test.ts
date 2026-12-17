import { QueryClient } from '@tanstack/react-query';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CampaignArtworkSelection } from '@/types/campaign.types';
import { buildCampaignSaveRequest, type CampaignSaveInput } from '../campaignSaveRequest';

const mocks = vi.hoisted(() => ({
  fetchArtworkTextureUrl: vi.fn(),
  fetchCampaignMockupDetail: vi.fn(),
  loadImageSize: vi.fn(),
  renderCampaignPreviewDataUrl: vi.fn(),
  uploadFile: vi.fn(),
}));

vi.mock('@/hooks/artwork/useArtworkTextureUrl', () => ({
  fetchArtworkTextureUrl: mocks.fetchArtworkTextureUrl,
}));
vi.mock('@/hooks/campaign/useCampaignMockupDetails', () => ({
  fetchCampaignMockupDetail: mocks.fetchCampaignMockupDetail,
}));
vi.mock('@/lib/artwork/imageCache', () => ({ loadImageSize: mocks.loadImageSize }));
vi.mock('../renderCampaignPreview', () => ({
  renderCampaignPreviewDataUrl: mocks.renderCampaignPreviewDataUrl,
}));
vi.mock('@/lib/artwork/thumbnailUpload', () => ({
  dataUrlToFile: vi.fn(async () => new File([], 'campaign-thumbnail')),
}));
vi.mock('@/lib/services/upload.service', () => ({ uploadFile: mocks.uploadFile }));

const textOption: CampaignOption = {
  id: 'set-5',
  type: 'text_input',
  label: 'Name',
  origin: 'custom',
  settings: createOptionSettings('text_input'),
};

const selection: CampaignArtworkSelection = {
  artwork: { id: '7', title: 'Art' },
  artworkPages: [],
  mockups: [],
  pageIds: {},
  transforms: {},
  sharedRatio: null,
  lockAspectRatio: true,
};

const input = (overrides: Partial<CampaignSaveInput> = {}): CampaignSaveInput => ({
  name: 'Summer drop',
  selection,
  products: [
    {
      id: 'gid://shopify/Product/1',
      legacyResourceId: '1',
      name: 'Tee',
      thumbnail: null,
      status: 'active',
      updatedAt: null,
      isSelectable: true,
    },
  ],
  mappings: [
    {
      productGid: 'gid://shopify/Product/1',
      variantGid: 'gid://shopify/ProductVariant/9',
      mockupId: '136',
    },
  ],
  options: [textOption],
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetchArtworkTextureUrl.mockResolvedValue('data:image/png;base64,ART');
  mocks.loadImageSize.mockResolvedValue({ width: 100, height: 100 });
  mocks.renderCampaignPreviewDataUrl.mockResolvedValue('data:image/webp;base64,THUMB');
  mocks.uploadFile.mockResolvedValue({ mediaId: 42 });
});

describe('buildCampaignSaveRequest', () => {
  it('sends only the name when no step changed', async () => {
    const body = await buildCampaignSaveRequest(new QueryClient(), input(), new Set());

    expect(body).toEqual({ name: 'Summer drop' });
    expect(mocks.fetchArtworkTextureUrl).not.toHaveBeenCalled();
  });

  it('omits the steps that did not change, so the server keeps them', async () => {
    const body = await buildCampaignSaveRequest(new QueryClient(), input(), new Set(['products']));

    expect(body).toEqual({
      name: 'Summer drop',
      products: [{ productGid: 'gid://shopify/Product/1' }],
      mappings: [
        {
          productGid: 'gid://shopify/Product/1',
          variantGid: 'gid://shopify/ProductVariant/9',
          mockupId: 136,
        },
      ],
    });
  });

  it('sends empty option sets when the user removed every option', async () => {
    const body = await buildCampaignSaveRequest(
      new QueryClient(),
      input({ options: [] }),
      new Set(['options']),
    );

    expect(body).toEqual({ name: 'Summer drop', optionSets: [], optionRules: [] });
  });

  it('sends the option sets when the options step changed', async () => {
    const body = await buildCampaignSaveRequest(new QueryClient(), input(), new Set(['options']));

    expect(body.optionSets).toEqual([expect.objectContaining({ id: 5, name: 'Name' })]);
    expect(body).not.toHaveProperty('products');
    expect(body).not.toHaveProperty('mockups');
  });

  it('sends the artwork, mockups and a new thumbnail when the artwork step changed', async () => {
    const withMockup: CampaignArtworkSelection = {
      ...selection,
      mockups: [{ id: '136', title: 'Mockup', thumbnail: 'https://cdn/mockup.png' }],
    };
    mocks.fetchCampaignMockupDetail.mockResolvedValue({ printAreas: [], mockupProductImages: [] });

    const body = await buildCampaignSaveRequest(
      new QueryClient(),
      input({ selection: withMockup }),
      new Set(['artwork']),
    );

    expect(body).toMatchObject({ name: 'Summer drop', artworkId: 7, thumbnailMediaId: 42 });
    expect(body.mockups).toEqual([expect.objectContaining({ mockupId: 136 })]);
    expect(body).not.toHaveProperty('products');
    expect(body).not.toHaveProperty('optionSets');
  });
  it('does not render or upload the thumbnail once the campaign was left', async () => {
    const withMockup: CampaignArtworkSelection = {
      ...selection,
      mockups: [{ id: '136', title: 'Mockup', thumbnail: 'https://cdn/mockup.png' }],
    };
    mocks.fetchCampaignMockupDetail.mockResolvedValue({ printAreas: [], mockupProductImages: [] });

    const body = await buildCampaignSaveRequest(
      new QueryClient(),
      input({ selection: withMockup }),
      new Set(['artwork']),
      () => false,
    );

    expect(mocks.renderCampaignPreviewDataUrl).not.toHaveBeenCalled();
    expect(mocks.uploadFile).not.toHaveBeenCalled();
    expect(body).not.toHaveProperty('thumbnailMediaId');
  });
});
