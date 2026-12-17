'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button as RACButton, Focusable } from 'react-aria-components';
import EmptyArtwork from '@/assets/images/campaign/empty_artwork.svg';
import EmptyMockup from '@/assets/images/campaign/empty_mockup.svg';
import NoResult from '@/assets/images/common/no-result.svg';
import Button from '@/components/system/Button/Button';
import { DialogContent, DialogRoot } from '@/components/system/Dialog/Dialog';
import { toast } from '@/components/system/Toast/Toast';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import UploadFileList from '@/components/upload/UploadFileList';
import {
  CAMPAIGN_ARTWORK_DEFAULT_SORT,
  CAMPAIGN_MOCKUP_DEFAULT_SORT,
  CAMPAIGN_MOCKUP_SORT_OPTIONS,
} from '@/constants/campaign.constants';
import { routesConstant } from '@/constants/router.constant';
import { useArtworkPages } from '@/hooks/campaign/useArtworkPages';
import { useCampaignArtworkList } from '@/hooks/campaign/useCampaignArtworkList';
import { useCampaignArtworkPlacement } from '@/hooks/campaign/useCampaignArtworkPlacement';
import { useCampaignMockupList } from '@/hooks/campaign/useCampaignMockupList';
import { useCampaignMockupUpload } from '@/hooks/campaign/useCampaignMockupUpload';
import { useSubmittedSearch } from '@/hooks/campaign/useSubmittedSearch';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';
import { artworkControllerFindOneOptions } from '@/lib/api/@tanstack/react-query.gen';
import { resolvePlacements } from '@/lib/campaign/campaignAutoPlace';
import { NO_ARTWORK_PAGES } from '@/lib/campaign/campaignSlotPages';
import { apiErrorMessage } from '@/utils/apiError.util';
import type { SortKey } from '@/types/artwork.types';
import type {
  CampaignArtworkSelection,
  CampaignMockupSort,
  SelectionItem,
} from '@/types/campaign.types';
import styles from '../Campaign.module.css';
import AddArtworkCard from './AddArtworkCard';
import AdjustPositionStep from './AdjustPositionStep';
import ArtworkCard from './ArtworkCard';
import SelectionStep from './SelectionStep';

const TOTAL_STEPS = 3;

export type CreateCampaignStep = 1 | 2 | 3;

interface CreateCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete?: (selection: CampaignArtworkSelection) => void;
  initialSelection?: CampaignArtworkSelection | null;
  hasOptions?: boolean;
  initialStep?: CreateCampaignStep;
}

export default function CreateCampaignModal({
  isOpen,
  onClose,
  onComplete,
  initialSelection,
  hasOptions = false,
  initialStep = 1,
}: CreateCampaignModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { confirmLeave } = useUnsavedChangesGuard(false);
  const [step, setStep] = useState<number>(initialStep);
  const artworkSearch = useSubmittedSearch();
  const mockupSearch = useSubmittedSearch();
  const [artworkSort, setArtworkSort] = useState<SortKey>(CAMPAIGN_ARTWORK_DEFAULT_SORT);
  const [mockupSort, setMockupSort] = useState<CampaignMockupSort>(CAMPAIGN_MOCKUP_DEFAULT_SORT);
  const [selectedArtwork, setSelectedArtwork] = useState<SelectionItem | null>(null);
  const [checkingArtworkId, setCheckingArtworkId] = useState<string | null>(null);
  const [selectedMockupItems, setSelectedMockupItems] = useState<Record<string, SelectionItem>>({});
  const checkingArtworkRef = useRef(false);
  const clearOptionsConfirmedRef = useRef(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const completionRef = useRef(0);

  const placement = useCampaignArtworkPlacement(initialSelection);
  const { reset: resetPlacement, dropMockup, clearSlots } = placement;

  const { pages: fetchedArtworkPages, isFetched: isArtworkFetched } = useArtworkPages(
    selectedArtwork?.id,
    isOpen,
  );
  const artworkPages = useMemo(() => {
    if (isArtworkFetched) return fetchedArtworkPages;
    return selectedArtwork && selectedArtwork.id === initialSelection?.artwork?.id
      ? initialSelection.artworkPages
      : NO_ARTWORK_PAGES;
  }, [fetchedArtworkPages, initialSelection, isArtworkFetched, selectedArtwork]);

  const selectedArtworkIds = useMemo(
    () => new Set(selectedArtwork ? [selectedArtwork.id] : []),
    [selectedArtwork],
  );

  const selectedMockupIds = useMemo(
    () => new Set(Object.keys(selectedMockupItems)),
    [selectedMockupItems],
  );

  const dropMockupSelection = useCallback(
    (itemId: string) => {
      setSelectedMockupItems((prev) => {
        if (!prev[itemId]) return prev;
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      dropMockup(itemId);
    },
    [dropMockup],
  );

  const selectUploadedMockup = useCallback((item: SelectionItem) => {
    setSelectedMockupItems((prev) => ({ ...prev, [item.id]: item }));
  }, []);

  const {
    uploadedMockups,
    uploadMockups,
    isUploading,
    cancelUploads,
    summary: uploadSummary,
    closeSummary: closeUploadSummary,
    reset: resetUploadedMockups,
  } = useCampaignMockupUpload({
    onUploaded: selectUploadedMockup,
    onUploadFailed: dropMockupSelection,
  });

  const {
    artworks,
    isLoading: isLoadingArtworks,
    isError: isArtworksError,
    hasNextPage: hasNextArtworkPage,
    isFetchingNextPage: isFetchingNextArtworkPage,
    fetchNextPage: fetchNextArtworkPage,
    refetch: refetchArtworks,
  } = useCampaignArtworkList({
    search: artworkSearch.submittedValue,
    sort: artworkSort,
    // Only step 1 lists artworks: Edit opens the modal on step 3.
    enabled: isOpen && step === 1,
  });

  const {
    mockups: libraryMockups,
    isLoading: isLoadingMockups,
    isError: isMockupsError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch: refetchMockups,
  } = useCampaignMockupList({
    search: mockupSearch.submittedValue,
    sort: mockupSort,
    enabled: isOpen,
  });

  const { reset: resetArtworkSearch } = artworkSearch;
  const { reset: resetMockupSearch } = mockupSearch;

  const resetState = useCallback(() => {
    setStep(initialStep);
    resetArtworkSearch();
    setArtworkSort(CAMPAIGN_ARTWORK_DEFAULT_SORT);
    resetMockupSearch();
    setMockupSort(CAMPAIGN_MOCKUP_DEFAULT_SORT);
    setSelectedArtwork(initialSelection?.artwork ?? null);
    setSelectedMockupItems(
      Object.fromEntries((initialSelection?.mockups ?? []).map((item) => [item.id, item])),
    );
    resetPlacement(initialSelection);
    resetUploadedMockups();
    clearOptionsConfirmedRef.current = false;
    completionRef.current += 1;
    setIsCompleting(false);
  }, [
    initialSelection,
    initialStep,
    resetArtworkSearch,
    resetMockupSearch,
    resetPlacement,
    resetUploadedMockups,
  ]);

  useEffect(() => {
    if (isOpen) resetState();
  }, [isOpen, resetState]);

  const handleUploadMockups = useCallback(
    (files: File[]) => {
      void uploadMockups(files);
    },
    [uploadMockups],
  );

  const toggleMockup = useCallback(
    (item: SelectionItem) => {
      if (item.id in selectedMockupItems) {
        dropMockupSelection(item.id);
        return;
      }
      setSelectedMockupItems((prev) => ({ ...prev, [item.id]: item }));
    },
    [dropMockupSelection, selectedMockupItems],
  );

  const refetchArtworkList = useCallback(() => void refetchArtworks(), [refetchArtworks]);
  const refetchMockupList = useCallback(() => void refetchMockups(), [refetchMockups]);

  const selectSingleArtwork = useCallback(
    async (item: SelectionItem) => {
      if (checkingArtworkRef.current) return;
      const proceed = async () => {
        checkingArtworkRef.current = true;
        setCheckingArtworkId(item.id);
        try {
          await queryClient.fetchQuery({
            ...artworkControllerFindOneOptions({ path: { id: Number(item.id) } }),
            staleTime: 0,
          });
          if (item.id !== selectedArtwork?.id) clearSlots();
          setSelectedArtwork(item);
          setStep(2);
        } catch (error) {
          console.error('Failed to verify campaign artwork:', error);
          toast.danger('This artwork is no longer available.');
          refetchArtworkList();
        } finally {
          checkingArtworkRef.current = false;
          setCheckingArtworkId(null);
        }
      };
      const committedArtworkId = initialSelection?.artwork?.id;
      if (
        hasOptions &&
        committedArtworkId != null &&
        item.id !== committedArtworkId &&
        !clearOptionsConfirmedRef.current
      ) {
        confirmLeave({
          title: 'Change artwork?',
          message: 'All options of this campaign will be removed.',
          confirmLabel: 'Change artwork',
          stayLabel: 'Cancel',
          onConfirm: () => {
            clearOptionsConfirmedRef.current = true;
            void proceed();
          },
        });
        return;
      }
      await proceed();
    },
    [
      clearSlots,
      confirmLeave,
      hasOptions,
      initialSelection?.artwork?.id,
      queryClient,
      refetchArtworkList,
      selectedArtwork,
    ],
  );

  const handleBack = () => {
    if (step === 2 && isUploading) cancelUploads();
    setStep((prev) => Math.max(1, prev - 1));
  };
  const handleNext = () => setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));

  const hasChanges = step > 1 || selectedArtwork !== null;

  const handleCancel = () => {
    if (!hasChanges) {
      onClose();
      return;
    }
    confirmLeave({
      primaryAction: 'stay',
      onConfirm: () => {
        completionRef.current += 1;
        cancelUploads();
        onClose();
      },
    });
  };

  const mockupItems = useMemo(() => {
    const uploadedIds = new Set(uploadedMockups.map((item) => item.id));
    return [...uploadedMockups, ...libraryMockups.filter((item) => !uploadedIds.has(item.id))];
  }, [uploadedMockups, libraryMockups]);
  const step3Mockups = useMemo(() => {
    const live = new Map(mockupItems.map((item) => [item.id, item]));
    return Object.entries(selectedMockupItems).map(
      ([id, remembered]) => live.get(id) ?? remembered,
    );
  }, [mockupItems, selectedMockupItems]);

  const handleDone = async () => {
    if (isCompleting || !selectedArtwork) return;
    const completion = completionRef.current + 1;
    completionRef.current = completion;
    setIsCompleting(true);
    try {
      const resolved = await resolvePlacements({
        queryClient,
        artworkId: Number(selectedArtwork.id),
        artworkPages,
        mockups: step3Mockups,
        pageIds: placement.pageIds,
        transforms: placement.transforms,
        sharedRatio: placement.sharedRatio,
      });
      if (completionRef.current !== completion) return;
      onComplete?.({
        artwork: selectedArtwork,
        artworkPages,
        mockups: step3Mockups,
        pageIds: resolved.pageIds,
        transforms: resolved.transforms,
        sharedRatio: placement.sharedRatio,
        lockAspectRatio: placement.lockAspectRatio,
      });
    } catch (error) {
      if (completionRef.current !== completion) return;
      console.error('Failed to complete campaign artwork step:', error);
      toast.danger(apiErrorMessage(error, 'Failed to apply the artwork. Please try again.'));
    } finally {
      if (completionRef.current === completion) setIsCompleting(false);
    }
  };

  const isNextDisabled = selectedMockupIds.size === 0 || isUploading;

  return (
    <DialogRoot
      isOpen={isOpen}
      onOpenChange={(open) => !open && handleCancel()}
      isDismissable={false}
      modalClassName={styles.modal}
    >
      <DialogContent className={styles.dialog} aria-label='Create campaign'>
        <div className='flex shrink-0 items-center gap-4 p-4'>
          <div className='flex min-w-0 shrink-0 grow basis-0 items-center'>
            {step > 1 && (
              <RACButton
                className='inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
                aria-label='Go back'
                onPress={handleBack}
              >
                <ArrowLeft size={24} aria-hidden='true' />
              </RACButton>
            )}
          </div>

          <div className='flex min-w-0 shrink-0 grow basis-0 items-center'>
            <div className='h-2 w-full overflow-hidden rounded-full bg-(--background-neutral-light)'>
              <div
                className='h-2 rounded-full bg-(--background-primary-default) transition-[width] duration-250'
                style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
              />
            </div>
          </div>

          <div className='flex min-w-0 shrink-0 grow basis-0 items-center justify-end gap-4'>
            <Button variant='outline' color='neutral' onPress={handleCancel}>
              Cancel
            </Button>
            {step === 2 && (
              <Tooltip
                content='Please wait for upload to complete'
                offset={6}
                isDisabled={!isUploading}
              >
                <Focusable>
                  <span className='inline-flex'>
                    <Button
                      variant='fill'
                      color='primary'
                      isDisabled={isNextDisabled}
                      className={isUploading ? 'pointer-events-none' : undefined}
                      onPress={handleNext}
                    >
                      Next
                    </Button>
                  </span>
                </Focusable>
              </Tooltip>
            )}
            {step === TOTAL_STEPS && (
              <Button
                variant='fill'
                color='primary'
                isDisabled={isCompleting}
                icon={isCompleting ? 'left' : 'none'}
                iconElement={<LoaderCircle size={16} className='animate-spin' aria-hidden />}
                onPress={() => void handleDone()}
              >
                Done
              </Button>
            )}
          </div>
        </div>

        {step === 1 && (
          <SelectionStep
            title='Choose an artwork'
            description='This artwork will be applied to the products in your campaign'
            searchPlaceholder='Search artwork...'
            items={artworks}
            searchValue={artworkSearch.inputValue}
            activeSearch={artworkSearch.submittedValue}
            onSearchChange={artworkSearch.setInputValue}
            onSearchSubmit={artworkSearch.submit}
            emptyIcon={EmptyArtwork}
            emptyLabel='No artworks yet'
            emptyActionLabel='Create artwork'
            onEmptyAction={() => router.push(routesConstant.artwork)}
            noResultIcon={NoResult}
            leadingCell={<AddArtworkCard onAdd={() => router.push(routesConstant.artwork)} />}
            renderItem={(item) => (
              <ArtworkCard
                item={item}
                isSelected={selectedArtworkIds.has(item.id)}
                onSelect={(picked) => void selectSingleArtwork(picked)}
                isBusy={item.id === checkingArtworkId}
              />
            )}
            sortBy={artworkSort === 'none' ? null : artworkSort}
            onSortChange={(key) => setArtworkSort((key as SortKey | null) ?? 'none')}
            isLoading={isLoadingArtworks}
            isError={isArtworksError}
            errorLabel='Failed to load artworks'
            loadingLabel='Loading artworks'
            onRetry={refetchArtworkList}
            hasNextPage={hasNextArtworkPage}
            isFetchingNextPage={isFetchingNextArtworkPage}
            fetchNextPage={fetchNextArtworkPage}
            overlay={
              checkingArtworkId ? (
                <div className='absolute inset-0 z-1 cursor-wait' aria-busy='true' />
              ) : null
            }
          />
        )}

        {step === 2 && (
          <SelectionStep
            title='Choose product mockups'
            description='These mockups will be applied to the products in your campaign.'
            searchPlaceholder='Search mockups...'
            items={mockupItems}
            selectedIds={selectedMockupIds}
            onToggle={toggleMockup}
            searchValue={mockupSearch.inputValue}
            activeSearch={mockupSearch.submittedValue}
            onSearchChange={mockupSearch.setInputValue}
            onSearchSubmit={mockupSearch.submit}
            emptyIcon={EmptyMockup}
            emptyLabel='No mockups yet'
            emptyActionLabel='Create mockup'
            onEmptyAction={() => router.push(routesConstant.mockup)}
            noResultIcon={NoResult}
            onUpload={handleUploadMockups}
            isUploadDisabled={isUploading}
            sortOptions={CAMPAIGN_MOCKUP_SORT_OPTIONS}
            sortBy={mockupSort}
            onSortChange={(key) =>
              setMockupSort((key as CampaignMockupSort | null) ?? CAMPAIGN_MOCKUP_DEFAULT_SORT)
            }
            isLoading={isLoadingMockups}
            isError={isMockupsError}
            errorLabel='Failed to load mockups'
            loadingLabel='Loading mockups'
            onRetry={refetchMockupList}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage}
            overlay={
              uploadSummary ? (
                <UploadFileList
                  files={uploadSummary.files}
                  title={`Upload ${uploadSummary.files.length} mockups: ${uploadSummary.success} success, ${uploadSummary.failed} failed`}
                  onClose={closeUploadSummary}
                />
              ) : null
            }
          />
        )}

        {step === 3 && (
          <AdjustPositionStep
            mockups={step3Mockups}
            artwork={selectedArtwork}
            artworkPages={artworkPages}
            placement={placement}
          />
        )}
      </DialogContent>
    </DialogRoot>
  );
}
