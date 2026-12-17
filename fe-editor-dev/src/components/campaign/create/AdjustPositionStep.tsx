'use client';

import { toast } from '@/components/system/Toast/Toast';
import classNames from 'classnames';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import Text from '@/components/system/Text/Text';
import { parsePlacementSlotKey } from '@makeit-pod/core/placement/model/binding';
import type { CampaignArtworkPlacement } from '@/hooks/campaign/useCampaignArtworkPlacement';
import { useArtworkTextureUrl } from '@/hooks/artwork/useArtworkTextureUrl';
import { useCampaignMockupDetails } from '@/hooks/campaign/useCampaignMockupDetails';
import { useCampaignSlotAreas } from '@/hooks/campaign/useCampaignSlotAreas';
import {
  useCampaignFirstPage,
  useCampaignSlotArtworkUrls,
} from '@/hooks/campaign/useCampaignSlotArtwork';
import { useInitializeSlotTransforms } from '@/hooks/campaign/useInitializeSlotTransforms';
import { useMockupScrollSpy } from '@/hooks/campaign/useMockupScrollSpy';
import { pageIdsUsedOnMockup, staleSlotKeys } from '@/lib/campaign/campaignSlotPages';
import type { CampaignArtworkPage, SelectionItem } from '@/types/campaign.types';
import CampaignArtworkToolbar from './CampaignArtworkToolbar';
import styles from './adjust/AdjustPosition.module.css';
import MockupPreview from './adjust/MockupPreview';
import MockupRail from './adjust/MockupRail';

interface AdjustPositionStepProps {
  mockups: SelectionItem[];
  artwork?: SelectionItem | null;
  artworkPages: CampaignArtworkPage[];
  placement: CampaignArtworkPlacement;
}

export default function AdjustPositionStep({
  mockups,
  artwork,
  artworkPages,
  placement,
}: AdjustPositionStepProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [activeSlotKey, setActiveSlotKey] = useState<string | null>(null);
  const [pickerSlotKey, setPickerSlotKey] = useState<string | null>(null);
  const [toolbarLayer, setToolbarLayer] = useState<HTMLDivElement | null>(null);
  const [adjustSlotKey, setAdjustSlotKey] = useState<string | null>(null);

  const artworkUrl = useArtworkTextureUrl(artwork?.id, artwork?.thumbnail);

  const { detailsByMockupId, pendingByMockupId, errorByMockupId, refetchByMockupId } =
    useCampaignMockupDetails(mockups);
  const { slotsByMockup, boundsBySlot } = useCampaignSlotAreas(mockups, detailsByMockupId);

  const {
    pageIds,
    transforms,
    sharedRatio,
    lockAspectRatio,
    setLockAspectRatio,
    setSlotPage,
    setTransform,
    initializeTransform,
    alignTransform,
    applyTransformToAllSlots,
  } = placement;

  const slotKeysByMockup = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(slotsByMockup).map(([mockupId, slots]) => [
          mockupId,
          new Set(slots.map((slot) => slot.key)),
        ]),
      ),
    [slotsByMockup],
  );

  useEffect(() => {
    for (const slotKey of staleSlotKeys(pageIds, slotKeysByMockup, artworkPages)) {
      setSlotPage(slotKey, null);
    }
  }, [artworkPages, pageIds, setSlotPage, slotKeysByMockup]);

  const firstPage = useCampaignFirstPage(artwork?.id, artworkPages, pageIds, artworkUrl);

  useInitializeSlotTransforms(
    artwork?.id,
    slotsByMockup,
    pageIds,
    transforms,
    initializeTransform,
    firstPage,
    sharedRatio,
  );

  const slotArtworkUrls = useCampaignSlotArtworkUrls(
    artwork?.id,
    artworkPages,
    pageIds,
    artworkUrl,
    firstPage,
  );

  const mockupIds = useMemo(() => mockups.map((mockup) => mockup.id), [mockups]);
  const { activeId, registerItem, scrollToMockup } = useMockupScrollSpy(scroller, mockupIds);

  const activeMockupId = activeSlotKey ? parsePlacementSlotKey(activeSlotKey)?.mockupId : null;
  const activeTransform = activeSlotKey ? (transforms[activeSlotKey] ?? null) : null;

  const isAdjustOpen = activeSlotKey != null && adjustSlotKey === activeSlotKey;

  const handleSelectSlot = useCallback((slotKey: string) => {
    setActiveSlotKey(slotKey);
    setAdjustSlotKey((current) => (current === slotKey ? current : null));
  }, []);
  const handleDeselect = useCallback(() => {
    setActiveSlotKey(null);
    setAdjustSlotKey(null);
  }, []);
  const handleOpenPicker = useCallback((slotKey: string) => {
    setAdjustSlotKey(null);
    setPickerSlotKey(slotKey);
  }, []);
  const handleClosePicker = useCallback(() => setPickerSlotKey(null), []);
  const handleCloseAdjust = useCallback(() => setAdjustSlotKey(null), []);
  const handleToggleAdjust = useCallback(() => {
    if (!activeSlotKey) return;
    setPickerSlotKey(null);
    setAdjustSlotKey((current) => (current === activeSlotKey ? null : activeSlotKey));
  }, [activeSlotKey]);
  const handleChangePage = useCallback(() => {
    if (activeSlotKey) handleOpenPicker(activeSlotKey);
  }, [activeSlotKey, handleOpenPicker]);

  const handlePickPage = useCallback(
    (slotKey: string, pageId: number) => {
      setPickerSlotKey(null);
      const mockupId = parsePlacementSlotKey(slotKey)?.mockupId;
      if (mockupId === undefined) return;
      if (pageIdsUsedOnMockup(pageIds, mockupId, slotKey, slotKeysByMockup[mockupId]).has(pageId))
        return;
      const current = pageIds[slotKey];
      if (current != null && current !== pageId) setSlotPage(slotKey, null);
      setSlotPage(slotKey, pageId);
      setActiveSlotKey(slotKey);
    },
    [pageIds, setSlotPage, slotKeysByMockup],
  );

  const handleAlign = useCallback(
    (alignment: Parameters<typeof alignTransform>[1]) => {
      const bounds = activeSlotKey ? boundsBySlot[activeSlotKey] : undefined;
      if (activeSlotKey && bounds) alignTransform(activeSlotKey, alignment, bounds);
    },
    [activeSlotKey, alignTransform, boundsBySlot],
  );

  const handleActiveTransformChange = useCallback(
    (next: Parameters<typeof setTransform>[1]) => {
      if (activeSlotKey) setTransform(activeSlotKey, next);
    },
    [activeSlotKey, setTransform],
  );

  const handleApplyForAll = useCallback(() => {
    if (activeSlotKey && applyTransformToAllSlots(activeSlotKey, boundsBySlot)) {
      toast.success('Applied to all mockups');
    }
  }, [activeSlotKey, applyTransformToAllSlots, boundsBySlot]);

  const handleScrollerPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget || event.target === contentRef.current) {
      handleDeselect();
    }
  };

  const toolbar = (
    <CampaignArtworkToolbar
      showApplyForAll={mockups.length > 1}
      isAdjustOpen={isAdjustOpen}
      isPickerOpen={activeSlotKey != null && pickerSlotKey === activeSlotKey}
      transform={activeTransform}
      lockAspectRatio={lockAspectRatio}
      onLockAspectRatioChange={setLockAspectRatio}
      onTransformChange={handleActiveTransformChange}
      onToggleAdjust={handleToggleAdjust}
      onCloseAdjust={handleCloseAdjust}
      onChangePage={handleChangePage}
      onAlign={handleAlign}
      onApplyForAll={handleApplyForAll}
    />
  );

  return (
    <>
      <div className='flex w-full shrink-0 flex-col items-center justify-center gap-8 px-4 pb-6'>
        <div className='flex w-full flex-col items-center gap-3 text-center'>
          <Text as='h2' size='24' weight='semibold' color='foreground'>
            Add artwork to the mockup’s print area
          </Text>
          <Text size='14' weight='regular' color='muted'>
            Add artwork then adjust its position on selected mockups
          </Text>
        </div>
      </div>

      <div className='relative min-h-0 shrink-0 grow basis-0'>
        <MockupRail items={mockups} activeId={activeId} onSelect={scrollToMockup} />
        <div
          ref={setScroller}
          data-adjust-scroller=''
          className='absolute inset-0 overflow-y-auto pt-16 pb-24 pl-27 md:px-27'
          onPointerDown={handleScrollerPointerDown}
        >
          <div ref={contentRef} className='flex w-full flex-col items-center gap-16 pr-7 md:pr-0'>
            {toolbarLayer &&
              mockups.map((mockup) => (
                <MockupPreview
                  key={mockup.id}
                  mockup={mockup}
                  scrollRoot={scroller}
                  artworkId={artwork?.id}
                  artworkPages={artworkPages}
                  artworkUrl={artworkUrl}
                  detail={detailsByMockupId[mockup.id]}
                  isDetailLoading={!detailsByMockupId[mockup.id] && !!pendingByMockupId[mockup.id]}
                  hasDetailError={!detailsByMockupId[mockup.id] && !!errorByMockupId[mockup.id]}
                  onRetry={refetchByMockupId[mockup.id]}
                  slots={slotsByMockup[mockup.id]}
                  pageIds={pageIds}
                  transforms={transforms}
                  slotArtworkUrls={slotArtworkUrls}
                  activeSlotKey={activeSlotKey}
                  pickerSlotKey={pickerSlotKey}
                  lockAspectRatio={lockAspectRatio}
                  toolbarLayer={toolbarLayer}
                  toolbar={mockup.id === activeMockupId ? toolbar : null}
                  registerItem={registerItem}
                  onSelectSlot={handleSelectSlot}
                  onDeselect={handleDeselect}
                  onTransformChange={setTransform}
                  onOpenPicker={handleOpenPicker}
                  onClosePicker={handleClosePicker}
                  onPickPage={handlePickPage}
                />
              ))}
          </div>
        </div>
        <div ref={setToolbarLayer} className='pointer-events-none absolute inset-0 z-20' />
        <div
          aria-hidden='true'
          className={classNames(
            'pointer-events-none absolute inset-x-0 top-0 z-10 h-12',
            styles.fade,
          )}
        />
      </div>
    </>
  );
}
