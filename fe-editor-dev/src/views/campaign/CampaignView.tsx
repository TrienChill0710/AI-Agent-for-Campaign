'use client';

import BrandLoader from '@/components/common/BrandLoader';
import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CreateCampaignModal, {
  type CreateCampaignStep,
} from '@/components/campaign/create/CreateCampaignModal';
import CampaignListing from '@/components/campaign/listing/CampaignListing';
import OptionSetsModal from '@/components/campaign/option-sets/OptionSetsModal';
import NewCampaignPage from '@/components/campaign/page/NewCampaignPage';
import LinkMockupModal from '@/components/campaign/products/LinkMockupModal';
import SelectProductsModal from '@/components/campaign/products/SelectProductsModal';
import { toast } from '@/components/system/Toast/Toast';
import {
  CAMPAIGN_DEFAULT_TITLE,
  CAMPAIGN_SAVE_FAILED_MESSAGE,
  CAMPAIGN_SCENARIO_OUTDATED_MESSAGE,
} from '@/constants/campaign.constants';
import { routesConstant } from '@/constants/router.constant';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { ARTWORK_TEXTURE_STALE_MS } from '@/hooks/artwork/useArtworkTextureUrl';
import { useShopifyProductVariants } from '@/hooks/campaign/products/useShopifyProductVariants';
import { useCampaignDirtySteps } from '@/hooks/campaign/useCampaignDirtySteps';
import { isCampaignCancelled, useCampaignDocument } from '@/hooks/campaign/useCampaignDocument';
import { useCampaignNotReadyDialog } from '@/hooks/campaign/useCampaignNotReadyDialog';
import {
  STEP_CARD_THUMBNAILS,
  useCampaignStepPreview,
} from '@/hooks/campaign/useCampaignStepPreview';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';
import {
  artworkControllerFindOneOptions,
  campaignControllerFindAllQueryKey,
  campaignControllerGenerateScenarioDraftsQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import type {
  CampaignControllerFindAllResponse,
  CampaignDetailDto,
  ScenarioApplyDto,
} from '@/lib/api/types.gen';
import { isCampaignNotReadyError, isScenarioSourceError } from '@/lib/campaign/campaignApi';
import {
  hydrateCampaignLinks,
  hydrateCampaignMappings,
  hydrateCampaignProducts,
  hydrateCampaignSelection,
} from '@/lib/campaign/campaignHydration';
import { planArtworkSave } from '@/lib/campaign/campaignArtworkSave';
import {
  hydrateCampaignOptions,
  mergeOptionServerIds,
  NO_OPTION_SERVER_IDS,
  withOptionServerIds,
} from '@/lib/campaign/campaignOptionSets';
import {
  buildCampaignSaveRequest,
  type CampaignDirtyStep,
  type CampaignSaveInput,
} from '@/lib/campaign/campaignSaveRequest';
import type {
  CampaignAction,
  CampaignArtworkSelection,
  CampaignProduct,
  CampaignVariantMapping,
  OptionSetsResult,
  SelectionItem,
  VariantMockupLinks,
} from '@/types/campaign.types';
import { apiErrorMessage } from '@/utils/apiError.util';

const LOAD_FAILED_MESSAGE = 'Failed to load campaign. Please try again.';
const EMPTY_MOCKUPS: SelectionItem[] = [];

const reportCampaignError = (error: unknown, context: string, fallback: string) => {
  // The user left the campaign; the save no longer applies to what is on screen.
  if (isCampaignCancelled(error)) return;
  console.error(`${context}:`, error);
  toast.danger(
    isScenarioSourceError(error)
      ? CAMPAIGN_SCENARIO_OUTDATED_MESSAGE
      : apiErrorMessage(error, fallback),
  );
};

const optionCountLabel = (count: number) => `${count} option${count === 1 ? '' : 's'}`;

const pruneLinks = (
  links: VariantMockupLinks,
  keepProductIds: string[],
  dropProductIds: string[],
  variantProductIndex: Record<string, string>,
) => {
  const keep = new Set(keepProductIds);
  const drop = new Set(dropProductIds);
  return Object.fromEntries(
    Object.entries(links).filter(([variantId]) => {
      const productId = variantProductIndex[variantId];
      return !productId || (keep.has(productId) && !drop.has(productId));
    }),
  );
};

const findCachedCampaignName = (queryClient: QueryClient, campaignId: string) =>
  queryClient
    .getQueriesData<CampaignControllerFindAllResponse>({
      queryKey: campaignControllerFindAllQueryKey(),
    })
    .flatMap(([, data]) => data?.data?.data ?? [])
    .find((campaign) => String(campaign.id) === campaignId)?.name;

interface CampaignViewProps {
  campaignId?: string;
}

export default function CampaignView({ campaignId: initialCampaignId }: CampaignViewProps = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    campaignId,
    detail,
    isLoading: isDetailLoading,
    isError: isDetailError,
    refetch: refetchDetail,
    save,
    reset: resetDocument,
    isSaving,
    publish,
    unpublish,
    isPublishing,
  } = useCampaignDocument(initialCampaignId);
  const notReadyDialog = useCampaignNotReadyDialog();
  const [title, setTitle] = useState(
    () =>
      (initialCampaignId ? findCachedCampaignName(queryClient, initialCampaignId) : undefined) ??
      CAMPAIGN_DEFAULT_TITLE,
  );
  const [isCampaignStarted, setIsCampaignStarted] = useState(Boolean(initialCampaignId));
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialStep, setCreateInitialStep] = useState<CreateCampaignStep>(1);
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [isLinkMockupOpen, setIsLinkMockupOpen] = useState(false);
  const [isOptionSetsOpen, setIsOptionSetsOpen] = useState(false);
  const [selection, setSelection] = useState<CampaignArtworkSelection | null>(null);
  const [productsResetKey, setProductsResetKey] = useState(0);
  const [savedProducts, setSavedProducts] = useState<CampaignProduct[]>([]);
  const [draftProducts, setDraftProducts] = useState<CampaignProduct[]>([]);
  const [savedLinks, setSavedLinks] = useState<VariantMockupLinks>({});
  const [draftLinks, setDraftLinks] = useState<VariantMockupLinks>({});
  const [savedMappings, setSavedMappings] = useState<CampaignVariantMapping[]>([]);
  const [savedOptions, setSavedOptions] = useState<CampaignOption[]>([]);
  const [pendingScenarioApply, setPendingScenarioApply] = useState<ScenarioApplyDto | undefined>(
    undefined,
  );
  const {
    dirtySteps,
    isDirty,
    markDirty,
    beginSave,
    reset: resetDirtySteps,
  } = useCampaignDirtySteps();
  const [pendingAction, setPendingAction] = useState<CampaignAction | null>(null);
  const variantProductIndexRef = useRef<Record<string, string>>({});
  const hydratedIdRef = useRef<number | null>(null);
  /** Server ids of options first saved with a client ref, for copies made before the save. */
  const optionServerIdsRef = useRef(NO_OPTION_SERVER_IDS);
  const { confirmLeave } = useUnsavedChangesGuard(isDirty);

  // Only the campaign opened from its URL is loaded into the steps. One created on this page
  // already has its steps here; loading it back would replace what the user did meanwhile.
  useEffect(() => {
    if (!detail || detail.id !== Number(initialCampaignId)) return;
    if (hydratedIdRef.current === detail.id) return;
    hydratedIdRef.current = detail.id;
    setTitle(detail.name);
    setSelection(hydrateCampaignSelection(detail));
    setSavedProducts(hydrateCampaignProducts(detail));
    setSavedLinks(hydrateCampaignLinks(detail));
    setSavedMappings(hydrateCampaignMappings(detail));
    setSavedOptions(hydrateCampaignOptions(detail));
    setPendingScenarioApply(undefined);
    setIsCampaignStarted(true);
  }, [detail, initialCampaignId]);

  useEffect(() => {
    if (!isDetailError) return;
    toast.danger(LOAD_FAILED_MESSAGE, undefined, {
      label: 'Retry',
      onClick: () => void refetchDetail(),
    });
  }, [isDetailError, refetchDetail]);

  const artworkNumericId = Number(selection?.artwork?.id);
  const hasArtwork = Number.isInteger(artworkNumericId) && artworkNumericId > 0;
  const { data: artworkResponse } = useQuery({
    ...artworkControllerFindOneOptions({ path: { id: artworkNumericId } }),
    enabled: hasArtwork,
    staleTime: ARTWORK_TEXTURE_STALE_MS,
  });

  const { artworkUrl: artworkTexture, previews: stepPreviews } = useCampaignStepPreview(selection);

  const unnamedLegacyIds = useMemo(
    () =>
      savedProducts.filter((product) => !product.name).map((product) => product.legacyResourceId),
    [savedProducts],
  );
  const { variantsByProductId: savedVariants } = useShopifyProductVariants(
    unnamedLegacyIds,
    unnamedLegacyIds.length > 0,
  );
  const namedSavedProducts = useMemo(
    () =>
      savedProducts.map((product) =>
        product.name
          ? product
          : { ...product, name: savedVariants[product.id]?.title ?? product.name },
      ),
    [savedProducts, savedVariants],
  );

  const artworkCard = useMemo(() => {
    const artwork = selection?.artwork;
    if (!artwork) return null;
    const fallback = detail?.thumbnail ?? artwork.thumbnail;
    return {
      name: artworkResponse?.data?.name ?? artwork.title,
      thumbnails: stepPreviews.length > 0 ? stepPreviews : fallback ? [fallback] : [],
    };
  }, [artworkResponse, detail?.thumbnail, selection, stepPreviews]);

  const productCard = useMemo(() => {
    const [first] = namedSavedProducts;
    if (!first) return null;
    return {
      name: first.name || 'Product',
      thumbnails: namedSavedProducts
        .flatMap((product) => (product.thumbnail ? [product.thumbnail] : []))
        .slice(0, STEP_CARD_THUMBNAILS),
      moreCount: namedSavedProducts.length - 1,
    };
  }, [namedSavedProducts]);

  const optionSetsCard = useMemo(
    () =>
      savedOptions.length > 0
        ? {
            name: optionCountLabel(savedOptions.length),
            thumbnails: artworkTexture ? [artworkTexture] : [],
          }
        : null,
    [artworkTexture, savedOptions],
  );

  const openCreate = (step: CreateCampaignStep) => {
    setCreateInitialStep(step);
    setIsCreateOpen(true);
  };

  /**
   * Saves the name and `steps`; the server keeps every other step as it is. A step the user
   * changes again while the save runs stays dirty.
   */
  const saveCampaign = useCallback(
    async (steps: Iterable<CampaignDirtyStep>, overrides: Partial<CampaignSaveInput> = {}) => {
      const sent = new Set<CampaignDirtyStep>([...steps, 'name']);
      const finish = beginSave(sent);
      const input: CampaignSaveInput = {
        name: title,
        selection,
        products: savedProducts,
        mappings: savedMappings,
        options: savedOptions,
        ...overrides,
      };
      const changesArtwork =
        sent.has('artwork') && Number(input.selection?.artwork?.id) !== detail?.artworkId;
      const clearScenarioApply = () =>
        setPendingScenarioApply((current) =>
          current === pendingScenarioApply ? undefined : current,
        );
      let saved: CampaignDetailDto;
      try {
        saved = await save((isCurrent) =>
          buildCampaignSaveRequest(
            queryClient,
            { ...input, scenarioApply: changesArtwork ? undefined : pendingScenarioApply },
            sent,
            isCurrent,
          ),
        );
      } catch (error) {
        if (isScenarioSourceError(error)) {
          clearScenarioApply();
          if (campaignId != null) {
            void queryClient.invalidateQueries({
              queryKey: campaignControllerGenerateScenarioDraftsQueryKey({ path: { campaignId } }),
            });
          }
        }
        throw error;
      }
      const clean = finish();
      if (sent.has('options')) {
        clearScenarioApply();
        optionServerIdsRef.current = mergeOptionServerIds(
          optionServerIdsRef.current,
          saved.clientRefMapping,
        );
        // Unchanged options are loaded from the response; options edited meanwhile keep the
        // edits and only take the server ids, so the next save updates them.
        if (clean.has('options') && saved.optionSets) {
          setSavedOptions(hydrateCampaignOptions(saved));
        } else {
          setSavedOptions((prev) => withOptionServerIds(prev, optionServerIdsRef.current));
        }
      }
      return saved;
    },
    [
      beginSave,
      campaignId,
      detail?.artworkId,
      pendingScenarioApply,
      queryClient,
      save,
      savedMappings,
      savedOptions,
      savedProducts,
      selection,
      title,
    ],
  );

  const saveSteps = async (steps: CampaignDirtyStep[], overrides: Partial<CampaignSaveInput>) => {
    for (const step of steps) markDirty(step);
    try {
      await saveCampaign(new Set([...dirtySteps, ...steps]), overrides);
    } catch (error) {
      reportCampaignError(error, 'Failed to save campaign step', CAMPAIGN_SAVE_FAILED_MESSAGE);
    }
  };

  const handleComplete = (next: CampaignArtworkSelection) => {
    setSelection(next);
    setIsCreateOpen(false);
    setIsCampaignStarted(true);
    const clearsOptions =
      savedOptions.length > 0 &&
      selection?.artwork != null &&
      next.artwork != null &&
      next.artwork.id !== selection.artwork.id;
    const plan = planArtworkSave({
      current: selection,
      next,
      links: savedLinks,
      mappings: savedMappings,
      hasProducts: savedProducts.length > 0,
    });
    if (plan.steps.length === 0) return;
    setSavedLinks(plan.links);
    setSavedMappings(plan.mappings);
    if (clearsOptions) {
      setSavedOptions([]);
      optionServerIdsRef.current = NO_OPTION_SERVER_IDS;
      setPendingScenarioApply(undefined);
      void saveSteps([...plan.steps, 'options'], {
        selection: next,
        mappings: plan.mappings,
        options: [],
      });
      return;
    }
    void saveSteps(plan.steps, { selection: next, mappings: plan.mappings });
  };

  const handleCreateClose = () => {
    setIsCreateOpen(false);
    setIsCampaignStarted(true);
  };

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    markDirty('name');
  };

  const runAction = async (action: CampaignAction, task: () => Promise<void>) => {
    setPendingAction(action);
    try {
      await task();
    } finally {
      setPendingAction(null);
    }
  };

  const handleSaveDraft = () =>
    runAction('draft', async () => {
      try {
        await saveCampaign(dirtySteps);
        toast.success('Campaign saved as draft');
      } catch (error) {
        reportCampaignError(error, 'Failed to save campaign draft', CAMPAIGN_SAVE_FAILED_MESSAGE);
      }
    });

  const handlePublish = () => {
    if (!selection?.artwork) {
      notReadyDialog.open(0);
      return Promise.resolve();
    }
    return runAction('publish', async () => {
      let completedStep = detail?.completedStep ?? 0;
      try {
        if (isDirty || campaignId == null) {
          completedStep = (await saveCampaign(dirtySteps)).completedStep;
        }
        await publish();
        toast.success('Campaign published');
      } catch (error) {
        if (isCampaignNotReadyError(error)) {
          notReadyDialog.open(completedStep);
          return;
        }
        reportCampaignError(
          error,
          'Failed to publish campaign',
          'Publish failed. Please try again.',
        );
      }
    });
  };

  const handleUnpublish = () =>
    runAction('unpublish', async () => {
      try {
        await unpublish();
        toast.success('Campaign unpublished');
      } catch (error) {
        reportCampaignError(
          error,
          'Failed to unpublish campaign',
          'Unpublish failed. Please try again.',
        );
      }
    });

  const leaveToListing = () => {
    if (initialCampaignId != null) {
      router.push(routesConstant.campaign);
      return;
    }
    resetDocument();
    setIsCampaignStarted(false);
    setSelection(null);
    setSavedProducts([]);
    setSavedLinks({});
    setSavedMappings([]);
    setSavedOptions([]);
    optionServerIdsRef.current = NO_OPTION_SERVER_IDS;
    setPendingScenarioApply(undefined);
    setTitle(CAMPAIGN_DEFAULT_TITLE);
    resetDirtySteps();
  };

  const handleBackToListing = () => {
    if (isDirty) confirmLeave({ onConfirm: leaveToListing });
    else leaveToListing();
  };

  const beginStep2Session = useCallback(() => {
    setDraftProducts(namedSavedProducts);
    setDraftLinks(savedLinks);
    setProductsResetKey((key) => key + 1);
  }, [namedSavedProducts, savedLinks]);

  const handleStartProducts = () => {
    beginStep2Session();
    setIsProductsOpen(true);
  };

  const handleEditProducts = () => {
    beginStep2Session();
    setIsLinkMockupOpen(true);
  };

  const handleProductsContinue = (products: CampaignProduct[], droppedIds: string[]) => {
    const keepIds = products.map((product) => product.id);
    setDraftLinks((prev) => pruneLinks(prev, keepIds, droppedIds, variantProductIndexRef.current));
    setDraftProducts(products);
    setIsProductsOpen(false);
    setIsLinkMockupOpen(true);
  };

  const handleVariantsIndexed = useCallback((index: Record<string, string>) => {
    variantProductIndexRef.current = { ...variantProductIndexRef.current, ...index };
  }, []);

  const handleMockupSave = (mappings: CampaignVariantMapping[]) => {
    setSavedProducts(draftProducts);
    setSavedLinks(draftLinks);
    setSavedMappings(mappings);
    setIsLinkMockupOpen(false);
    void saveSteps(['products'], { products: draftProducts, mappings });
  };

  const handleOptionSetsClose = (result: OptionSetsResult | null) => {
    setIsOptionSetsOpen(false);
    if (!result) return;
    // The modal may have opened on options from before a save that gave them server ids.
    setSavedOptions(withOptionServerIds(result.options, optionServerIdsRef.current));
    setPendingScenarioApply(result.scenarioApply);
    markDirty('options');
  };

  const handleStep2Leave = () => {
    setDraftProducts(namedSavedProducts);
    setDraftLinks(savedLinks);
    setIsProductsOpen(false);
    setIsLinkMockupOpen(false);
  };

  return (
    <div className='h-full' style={{ background: 'var(--background-common-canvas)' }}>
      {isCampaignStarted && isDetailLoading && <BrandLoader label='Loading campaign' />}
      {isCampaignStarted ? (
        <NewCampaignPage
          title={title}
          onTitleChange={handleTitleChange}
          onBack={handleBackToListing}
          status={detail?.status}
          isLoading={isDetailLoading}
          isBusy={isSaving || isPublishing}
          pendingAction={pendingAction}
          canPublish={Boolean(artworkCard && productCard && optionSetsCard)}
          selection={selection}
          options={savedOptions}
          productName={namedSavedProducts[0]?.name}
          artworkCard={artworkCard}
          onStartArtwork={() => openCreate(1)}
          onEditArtwork={() => openCreate(3)}
          productCard={productCard}
          onStartProducts={handleStartProducts}
          onEditProducts={handleEditProducts}
          optionSetsCard={optionSetsCard}
          onStartOptionSets={() => setIsOptionSetsOpen(true)}
          onEditOptionSets={() => setIsOptionSetsOpen(true)}
          onSaveDraft={() => void handleSaveDraft()}
          onPublish={() => void handlePublish()}
          onUnpublish={() => void handleUnpublish()}
        />
      ) : (
        <CampaignListing onCreate={() => openCreate(1)} />
      )}
      <CreateCampaignModal
        isOpen={isCreateOpen}
        onClose={handleCreateClose}
        onComplete={handleComplete}
        initialSelection={selection}
        hasOptions={savedOptions.length > 0}
        initialStep={createInitialStep}
      />
      <SelectProductsModal
        isOpen={isProductsOpen}
        onClose={handleStep2Leave}
        onContinue={handleProductsContinue}
        initialProducts={draftProducts}
        resetKey={productsResetKey}
        campaignId={campaignId}
      />
      <LinkMockupModal
        isOpen={isLinkMockupOpen}
        products={draftProducts}
        mockups={selection?.mockups ?? EMPTY_MOCKUPS}
        links={draftLinks}
        onLinksChange={setDraftLinks}
        onVariantsIndexed={handleVariantsIndexed}
        onClose={handleStep2Leave}
        onBack={() => {
          setIsLinkMockupOpen(false);
          setIsProductsOpen(true);
        }}
        onSave={handleMockupSave}
      />
      <OptionSetsModal
        isOpen={isOptionSetsOpen}
        onClose={handleOptionSetsClose}
        campaignId={campaignId}
        artworkId={selection?.artwork?.id}
        artworkThumbnail={selection?.artwork?.thumbnail ?? ''}
        initialOptions={savedOptions}
        initialScenarioApply={pendingScenarioApply}
        campaignTitle={title}
      />
    </div>
  );
}
