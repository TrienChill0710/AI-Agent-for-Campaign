/**
 * How the campaign page saves: which steps each action sends, and that local edits are not
 * replaced by what the server answers. The modals and the page are stubs that keep their
 * props, so a test drives the page through the same callbacks the real components call.
 */
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import type { ComponentProps, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type CreateCampaignModal from '@/components/campaign/create/CreateCampaignModal';
import type OptionSetsModal from '@/components/campaign/option-sets/OptionSetsModal';
import type NewCampaignPage from '@/components/campaign/page/NewCampaignPage';
import type LinkMockupModal from '@/components/campaign/products/LinkMockupModal';
import type SelectProductsModal from '@/components/campaign/products/SelectProductsModal';
import type { CampaignDocument } from '@/hooks/campaign/useCampaignDocument';
import type { CampaignDetailDto, CampaignOptionSetResponseDto } from '@/lib/api/types.gen';
import type { CampaignSaveInput } from '@/lib/campaign/campaignSaveRequest';
import type { CampaignArtworkSelection, CampaignProduct } from '@/types/campaign.types';
import CampaignView from '../CampaignView';

interface StubProps {
  page?: ComponentProps<typeof NewCampaignPage>;
  create?: ComponentProps<typeof CreateCampaignModal>;
  products?: ComponentProps<typeof SelectProductsModal>;
  link?: ComponentProps<typeof LinkMockupModal>;
  options?: ComponentProps<typeof OptionSetsModal>;
}

const mocks = vi.hoisted(() => {
  const props: StubProps = {};
  /** A stub component that keeps its latest props under `key`. */
  const keepProps =
    <K extends keyof StubProps>(key: K) =>
    (next: NonNullable<StubProps[K]>) => {
      props[key] = next;
      return null;
    };
  return {
    props,
    keepProps,
    document: null as unknown as CampaignDocument,
    build: vi.fn(),
    saveResponse: vi.fn(),
  };
});

vi.mock('@/components/common/BrandLoader', () => ({ default: () => null }));
vi.mock('@/components/campaign/page/NewCampaignPage', () => ({ default: mocks.keepProps('page') }));
vi.mock('@/components/campaign/create/CreateCampaignModal', () => ({
  default: mocks.keepProps('create'),
}));
vi.mock('@/components/campaign/products/SelectProductsModal', () => ({
  default: mocks.keepProps('products'),
}));
vi.mock('@/components/campaign/products/LinkMockupModal', () => ({
  default: mocks.keepProps('link'),
}));
vi.mock('@/components/campaign/option-sets/OptionSetsModal', () => ({
  default: mocks.keepProps('options'),
}));
vi.mock('@/components/campaign/listing/CampaignListing', () => ({ default: () => null }));
vi.mock('@/components/system/Toast/Toast', () => ({
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/campaign/useCampaignDocument', () => ({
  useCampaignDocument: () => mocks.document,
  isCampaignCancelled: () => false,
}));
vi.mock('@/lib/campaign/campaignSaveRequest', () => ({
  buildCampaignSaveRequest: mocks.build,
}));
vi.mock('@/hooks/artwork/useArtworkTextureUrl', () => ({ ARTWORK_TEXTURE_STALE_MS: 0 }));
vi.mock('@/hooks/campaign/useCampaignStepPreview', () => ({
  STEP_CARD_THUMBNAILS: 2,
  useCampaignStepPreview: () => ({ artworkUrl: undefined, previews: [] }),
}));
vi.mock('@/hooks/campaign/products/useShopifyProductVariants', () => ({
  useShopifyProductVariants: () => ({ variantsByProductId: {} }),
}));
vi.mock('@/hooks/campaign/useCampaignNotReadyDialog', () => ({
  useCampaignNotReadyDialog: () => ({ open: vi.fn() }),
}));
vi.mock('@/hooks/editor/useUnsavedChangesGuard', () => ({
  useUnsavedChangesGuard: () => ({ confirmLeave: vi.fn() }),
}));
vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  campaignControllerFindAllQueryKey: () => ['campaigns'],
  artworkControllerFindOneOptions: ({ path }: { path: { id: number } }) => ({
    queryKey: ['artwork', path.id],
    queryFn: async () => ({ data: { id: path.id, name: 'Art' } }),
  }),
}));

const STAMP = '2026-11-06T00:00:00.000Z';

const detail = (overrides: Partial<CampaignDetailDto> = {}): CampaignDetailDto => ({
  id: 5,
  name: 'Saved campaign',
  status: 'DRAFT',
  completedStep: 2,
  artworkId: 7,
  thumbnailMediaId: null,
  thumbnail: null,
  createdAt: STAMP,
  updatedAt: STAMP,
  mockups: [136, 137].map((mockupId) => ({
    campaignMockupId: mockupId - 100,
    mockupId,
    name: `Mockup ${mockupId}`,
    thumbnailUrl: null,
    placements: [],
  })),
  products: [
    {
      id: 1,
      productGid: 'gid://shopify/Product/1',
      title: null,
      thumbnailUrl: null,
      sortOrder: 0,
      variantMappings: [
        { id: 1, variantGid: 'variant-1', campaignMockupId: 36, mockupId: 136 },
        { id: 2, variantGid: 'variant-2', campaignMockupId: 37, mockupId: 137 },
      ],
    },
  ],
  ...overrides,
});

const fakeDocument = (overrides: Partial<CampaignDocument> = {}): CampaignDocument => ({
  campaignId: null,
  detail: undefined,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
  save: vi.fn(async (buildBody) => {
    await buildBody(() => true);
    return mocks.saveResponse();
  }),
  reset: vi.fn(),
  isSaving: false,
  publish: vi.fn(),
  unpublish: vi.fn(),
  isPublishing: false,
  ...overrides,
});

const selection = (mockupIds: string[]): CampaignArtworkSelection => ({
  artwork: { id: '7', title: 'Art' },
  artworkPages: [],
  mockups: mockupIds.map((id) => ({ id, title: `Mockup ${id}` })),
  pageIds: {},
  transforms: {},
  sharedRatio: null,
  lockAspectRatio: true,
});

const textOption = (id: string, label: string): CampaignOption => ({
  id,
  type: 'text_input',
  label,
  origin: 'custom',
  templateId: null,
  settings: createOptionSettings('text_input'),
});

const optionSetResponse = (id: number, name: string): CampaignOptionSetResponseDto => ({
  id,
  campaignId: 5,
  name,
  type: 'TEXT_INPUT',
  origin: 'CUSTOM',
  position: 0,
  settings: {},
  optionItems: [],
  createdAt: STAMP,
  updatedAt: STAMP,
});

/** The steps and the data of save number `index`. */
const savedRequest = (index = 0) => {
  const [, input, steps] = mocks.build.mock.calls[index] as [
    unknown,
    CampaignSaveInput,
    ReadonlySet<string>,
  ];
  return { input, steps: [...steps].sort() };
};

function setup(campaignId?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<CampaignView campaignId={campaignId} />, { wrapper });
}

/** The latest props of a stub, which must be rendered. */
const shown = <K extends keyof StubProps>(key: K): NonNullable<StubProps[K]> => {
  const props = mocks.props[key];
  if (!props) throw new Error(`${key} is not rendered`);
  return props as NonNullable<StubProps[K]>;
};

const page = () => shown('page');

/** Presses Done in the Step 1 modal with `next`. */
const completeStep1 = (next: CampaignArtworkSelection) => {
  const { onComplete } = shown('create');
  if (!onComplete) throw new Error('The Step 1 modal has no Done handler');
  onComplete(next);
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const key of Object.keys(mocks.props)) delete mocks.props[key as keyof StubProps];
  mocks.document = fakeDocument();
  mocks.build.mockImplementation(async (_client, input, steps) => ({ input, steps }));
  mocks.saveResponse.mockResolvedValue(detail({ optionSets: [] }));
});

describe('CampaignView saving', () => {
  it('saves only Step 1 when the artwork step of a new campaign is done', async () => {
    setup();

    await act(async () => completeStep1(selection(['136'])));

    expect(mocks.document.save).toHaveBeenCalledTimes(1);
    expect(savedRequest().steps).toEqual(['artwork', 'name']);
  });

  it('sends Step 2 without the links to a mockup removed in Step 1', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    setup('5');

    await act(async () => completeStep1(selection(['136'])));

    const { input, steps } = savedRequest();
    expect(steps).toEqual(['artwork', 'name', 'products']);
    expect(input.mappings.map((mapping) => mapping.variantGid)).toEqual(['variant-1']);
    expect(input.selection?.mockups.map((mockup) => mockup.id)).toEqual(['136']);
  });

  it('saves nothing when Step 1 is done without a change', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    setup('5');

    await act(async () => completeStep1(selection(['136', '137'])));

    expect(mocks.document.save).not.toHaveBeenCalled();
  });

  it('saves only Step 2 when the products are linked', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    setup('5');
    const product: CampaignProduct = {
      id: 'gid://shopify/Product/2',
      legacyResourceId: '2',
      name: 'Hoodie',
      thumbnail: null,
      status: 'active',
      updatedAt: null,
      isSelectable: true,
    };
    const mappings = [{ productGid: product.id, variantGid: 'variant-9', mockupId: '136' }];

    act(() => page().onStartProducts());
    act(() => shown('products').onContinue([product], []));
    await act(async () => shown('link').onSave(mappings));

    const { input, steps } = savedRequest();
    expect(steps).toEqual(['name', 'products']);
    expect(input.products).toEqual([product]);
    expect(input.mappings).toEqual(mappings);
  });

  it('sends every changed step on Save as draft', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    setup('5');

    act(() => shown('options').onClose({ options: [textOption('local-1', 'Name')] }));
    act(() => page().onTitleChange('Renamed'));
    await act(async () => page().onSaveDraft());

    const { input, steps } = savedRequest();
    expect(steps).toEqual(['name', 'options']);
    expect(input.name).toBe('Renamed');
  });
});

describe('CampaignView loading', () => {
  it('loads the campaign opened from its URL', () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    setup('5');

    expect(page().title).toBe('Saved campaign');
    expect(page().selection?.mockups.map((mockup) => mockup.id)).toEqual(['136', '137']);
  });

  it('does not load back a campaign it created', async () => {
    const view = setup();
    await act(async () => completeStep1(selection(['136'])));
    act(() => page().onTitleChange('My title'));

    mocks.document = fakeDocument({
      campaignId: 5,
      detail: detail({ name: 'Server name', mockups: [] }),
    });
    view.rerender(<CampaignView />);

    expect(page().title).toBe('My title');
    expect(page().selection?.mockups.map((mockup) => mockup.id)).toEqual(['136']);
  });
});

describe('CampaignView option sets', () => {
  it('takes the saved options from the response when they did not change meanwhile', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    mocks.saveResponse.mockResolvedValue(
      detail({
        optionSets: [optionSetResponse(900, 'Name')],
        clientRefMapping: { optionSets: [{ clientRef: 'local-1', id: 900 }], optionItems: [] },
      }),
    );
    setup('5');

    act(() => shown('options').onClose({ options: [textOption('local-1', 'Name')] }));
    await act(async () => page().onSaveDraft());

    expect(page().options.map((option) => option.id)).toEqual(['set-900']);
  });

  it('keeps options edited while the save ran, with the ids the server gave', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    let answer!: (saved: CampaignDetailDto) => void;
    mocks.saveResponse.mockReturnValue(
      new Promise<CampaignDetailDto>((resolve) => {
        answer = resolve;
      }),
    );
    setup('5');

    act(() => shown('options').onClose({ options: [textOption('local-1', 'Name')] }));
    act(() => page().onSaveDraft());
    // The user renames the option while the save is running.
    act(() => shown('options').onClose({ options: [textOption('local-1', 'Full name')] }));
    await act(async () => {
      answer(
        detail({
          optionSets: [optionSetResponse(900, 'Name')],
          clientRefMapping: { optionSets: [{ clientRef: 'local-1', id: 900 }], optionItems: [] },
        }),
      );
    });

    expect(page().options.map((option) => [option.id, option.label])).toEqual([
      ['set-900', 'Full name'],
    ]);
  });

  it('gives options from a modal opened before the save the ids the server gave', async () => {
    mocks.document = fakeDocument({ campaignId: 5, detail: detail() });
    mocks.saveResponse.mockResolvedValue(
      detail({
        optionSets: [optionSetResponse(900, 'Name')],
        clientRefMapping: { optionSets: [{ clientRef: 'local-1', id: 900 }], optionItems: [] },
      }),
    );
    setup('5');

    act(() => shown('options').onClose({ options: [textOption('local-1', 'Name')] }));
    await act(async () => page().onSaveDraft());
    // A copy of the options made before the save comes back from the modal.
    act(() => shown('options').onClose({ options: [textOption('local-1', 'Name 2')] }));

    expect(page().options.map((option) => option.id)).toEqual(['set-900']);
  });
});
