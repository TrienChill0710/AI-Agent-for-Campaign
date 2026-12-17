'use client';

import { AlertTriangle } from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  memo,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import { CAMPAIGN_CANVAS_SIZE } from '@/constants/campaign.constants';
import { listMockupBindings } from '@makeit-pod/core/placement/model/binding';
import type {
  CampaignArtworkTransform,
  CampaignArtworkTransforms,
} from '@makeit-pod/core/placement/model/placement';
import { validatePlacements } from '@makeit-pod/core/placement/validate';
import { resolvePrintAreaEffectMode } from '@makeit-pod/core/mockup/transform/printAreaEffectMode';
import { useCampaignSlotArtworkImages } from '@/hooks/campaign/useCampaignSlotArtwork';
import { useLogicalScale } from '@/hooks/campaign/useLogicalScale';
import { useNearViewport } from '@/hooks/campaign/useNearViewport';
import { type CampaignSlotArea, slotBoundsOf } from '@/lib/campaign/campaignSlotAreas';
import {
  type CampaignSlotArtwork,
  pageIdsUsedOnMockup,
  slotArtworkOf,
} from '@/lib/campaign/campaignSlotPages';
import { slotBounds, slotCorners } from '@/lib/campaign/slotQuad';
import type {
  CampaignArtworkPage,
  CampaignMockupDetail,
  CampaignSlotPages,
  SelectionItem,
} from '@/types/campaign.types';
import { CampaignArtworkCanvasLoader } from '../canvas/CampaignArtworkCanvasLoader';
import CanvasAddButton from './CanvasAddButton';
import MockupImagePlaceholder from './MockupImagePlaceholder';
import SlotAddButton from './SlotAddButton';
import SlotPagePicker from './SlotPagePicker';

const STAGE_MOUNT_MARGIN = '150% 0px';
const CANVAS_CIRCLE_TOP = 194;
const CANVAS_CIRCLE_SIZE = 40;
const DETAIL_ERROR_LABEL = 'Failed to load artwork position data. Please try again.';

const OVERFLOW_LABEL = {
  partial: 'Part of the artwork is outside the print area and will be cropped.',
  full: 'The artwork is outside the print area and will not be printed.',
} as const;

type SlotStatus = 'empty' | 'unavailable' | 'loading' | 'placed';

interface MockupPreviewProps {
  mockup: SelectionItem;
  scrollRoot: HTMLElement | null;
  artworkId: string | undefined;
  artworkPages: CampaignArtworkPage[];
  artworkUrl: string | undefined;
  detail: CampaignMockupDetail | undefined;
  isDetailLoading: boolean;
  hasDetailError: boolean;
  onRetry: (() => void) | undefined;
  slots: CampaignSlotArea[] | undefined;
  pageIds: CampaignSlotPages;
  transforms: CampaignArtworkTransforms;
  slotArtworkUrls: CampaignSlotArtwork<string>;
  activeSlotKey: string | null;
  pickerSlotKey: string | null;
  lockAspectRatio: boolean;
  toolbar: ReactNode;
  toolbarLayer: HTMLElement;
  registerItem: (id: string, element: HTMLElement | null) => void;
  onSelectSlot: (slotKey: string) => void;
  onDeselect: () => void;
  onTransformChange: (slotKey: string, next: CampaignArtworkTransform) => void;
  onOpenPicker: (slotKey: string) => void;
  onClosePicker: () => void;
  onPickPage: (slotKey: string, pageId: number) => void;
}

function MockupPreview({
  mockup,
  scrollRoot,
  artworkId,
  artworkPages,
  artworkUrl,
  detail,
  isDetailLoading,
  hasDetailError,
  onRetry,
  slots,
  pageIds,
  transforms,
  slotArtworkUrls,
  activeSlotKey,
  pickerSlotKey,
  lockAspectRatio,
  toolbar,
  toolbarLayer,
  registerItem,
  onSelectSlot,
  onDeselect,
  onTransformChange,
  onOpenPicker,
  onClosePicker,
  onPickPage,
}: MockupPreviewProps) {
  const itemRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const toolbarBarRef = useMemo<RefObject<Element | null>>(
    () => ({
      get current() {
        return toolbarRef.current?.querySelector('[role="toolbar"]') ?? null;
      },
    }),
    [],
  );
  const isNear = useNearViewport(itemRef, scrollRoot, STAGE_MOUNT_MARGIN);
  const scale = useLogicalScale(itemRef, CAMPAIGN_CANVAS_SIZE);

  const slotKeys = useMemo(() => new Set((slots ?? []).map((slot) => slot.key)), [slots]);
  const ownActiveSlotKey = activeSlotKey && slotKeys.has(activeSlotKey) ? activeSlotKey : null;
  const ownPickerSlot = useMemo(
    () => slots?.find((slot) => slot.key === pickerSlotKey) ?? null,
    [pickerSlotKey, slots],
  );
  const isPickerOnToolbar =
    !!ownPickerSlot && ownPickerSlot.key === ownActiveSlotKey && pageIds[ownPickerSlot.key] != null;
  const isReady = !!slots && !isDetailLoading && !hasDetailError;
  const isStageMounted = isReady && (isNear || !!ownActiveSlotKey);
  const [isStagePainted, setIsStagePainted] = useState(false);
  const handlePainted = useCallback(() => setIsStagePainted(true), []);
  const [renderedSlots, setRenderedSlots] = useState<Record<string, boolean>>({});
  const handleSlotRendered = useCallback(
    (slotKey: string, isRendered: boolean) =>
      setRenderedSlots((prev) =>
        prev[slotKey] === isRendered ? prev : { ...prev, [slotKey]: isRendered },
      ),
    [],
  );

  useEffect(() => {
    if (!isStageMounted) setIsStagePainted(false);
  }, [isStageMounted]);

  const ownSlotArtworkUrls = useMemo(() => {
    const own: Record<string, string | null | undefined> = {};
    for (const key of slotKeys) if (key in slotArtworkUrls) own[key] = slotArtworkUrls[key];
    return own;
  }, [slotArtworkUrls, slotKeys]);

  const { artworkImage, slotArtworkImages } = useCampaignSlotArtworkImages(
    isStageMounted ? artworkUrl : undefined,
    isStageMounted ? ownSlotArtworkUrls : undefined,
  );

  const statusOf = (slot: CampaignSlotArea): SlotStatus => {
    if (pageIds[slot.key] == null) return 'empty';
    const url = slotArtworkUrls[slot.key];
    if (url === null) return 'unavailable';
    if (url === undefined || !transforms[slot.key]) return 'loading';
    const image = slotArtworkOf(slotArtworkImages, slot.key, artworkImage);
    if (isStageMounted && image === undefined) return 'loading';
    return image === null ? 'unavailable' : 'placed';
  };

  const shownRef = useRef<
    Record<string, { image: HTMLImageElement; transform: CampaignArtworkTransform }>
  >({});
  const awaitingFirstPageRef = useRef(new Set<string>());
  const [, setSettledVersion] = useState(0);
  const canvasTransforms: Record<string, CampaignArtworkTransform | undefined> = { ...transforms };
  const canvasImages: Record<string, HTMLImageElement | null | undefined> = {
    ...slotArtworkImages,
  };
  for (const slot of slots ?? []) {
    const status = statusOf(slot);
    if (status === 'empty') awaitingFirstPageRef.current.add(slot.key);
    else if (status === 'unavailable') awaitingFirstPageRef.current.delete(slot.key);
    const image = slotArtworkOf(slotArtworkImages, slot.key, artworkImage);
    if (status === 'placed' && image && transforms[slot.key]) {
      shownRef.current[slot.key] = {
        image,
        transform: transforms[slot.key] as CampaignArtworkTransform,
      };
    } else if (status === 'loading' && shownRef.current[slot.key]) {
      canvasTransforms[slot.key] = shownRef.current[slot.key].transform;
      canvasImages[slot.key] = shownRef.current[slot.key].image;
    } else {
      delete shownRef.current[slot.key];
    }
  }

  const paintedKeys = (slots ?? [])
    .filter(
      (slot) =>
        statusOf(slot) === 'placed' &&
        awaitingFirstPageRef.current.has(slot.key) &&
        (!slot.printArea ||
          resolvePrintAreaEffectMode(slot.printArea) === 'plain' ||
          renderedSlots[slot.key]),
    )
    .map((slot) => slot.key)
    .join('|');

  useEffect(() => {
    if (!paintedKeys) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        for (const key of paintedKeys.split('|')) awaitingFirstPageRef.current.delete(key);
        setSettledVersion((version) => version + 1);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [paintedKeys]);

  const overflowCoverage = useMemo(() => {
    if (!slots) return null;
    const boundsBySlot = Object.fromEntries(slots.map((slot) => [slot.key, slotBoundsOf(slot)]));
    const coverages = validatePlacements({
      bindings: listMockupBindings(mockup.id, detail?.printAreas ?? []),
      transforms,
      boundsBySlot,
    }).flatMap((issue) => (issue.code === 'placement-overflow' ? [issue.coverage] : []));
    if (coverages.includes('full')) return 'full';
    return coverages.length > 0 ? 'partial' : null;
  }, [detail, mockup.id, slots, transforms]);

  const anchorBox = useMemo(() => {
    if (!ownPickerSlot) return null;
    if (!ownPickerSlot.printArea) {
      const left = (CAMPAIGN_CANVAS_SIZE - CANVAS_CIRCLE_SIZE) / 2;
      return {
        left,
        top: CANVAS_CIRCLE_TOP,
        width: CANVAS_CIRCLE_SIZE,
        height: CANVAS_CIRCLE_SIZE,
      };
    }
    return slotBounds(ownPickerSlot);
  }, [ownPickerSlot]);

  const hasPages = artworkPages.length > 0;
  const openPicker = useCallback(
    (slotKey: string) => {
      if (hasPages) onOpenPicker(slotKey);
    },
    [hasPages, onOpenPicker],
  );

  const mockupId = mockup.id;
  const registerRef = useCallback(
    (element: HTMLDivElement | null) => {
      itemRef.current = element;
      registerItem(mockupId, element);
    },
    [mockupId, registerItem],
  );

  const handlePickPage = useCallback(
    (slotKey: string, pageId: number) => {
      onPickPage(slotKey, pageId);
      requestAnimationFrame(() => itemRef.current?.focus({ preventScroll: true }));
    },
    [onPickPage],
  );

  const pickerDisabledPageIds = useMemo(
    () =>
      ownPickerSlot
        ? pageIdsUsedOnMockup(pageIds, mockup.id, ownPickerSlot.key, slotKeys)
        : new Set<number>(),
    [mockup.id, ownPickerSlot, pageIds, slotKeys],
  );

  return (
    <div
      ref={registerRef}
      data-mockup-preview={mockup.id}
      tabIndex={-1}
      className='relative aspect-square w-full max-w-125 shrink-0 outline-none'
      style={ownActiveSlotKey ? { zIndex: 10 } : undefined}
    >
      <p className='absolute -top-7 -left-px m-0 max-w-full truncate t12-medium whitespace-nowrap text-(--content-neutral-medium)'>
        {mockup.title}
      </p>

      <div className='absolute inset-0 overflow-hidden bg-(--background-white-default)'>
        {!isStagePainted && (
          <MockupImagePlaceholder url={mockup.thumbnail} detail={detail} scale={scale} />
        )}
      </div>

      {isStageMounted && slots && (
        <CampaignArtworkCanvasLoader
          mockupUrl={mockup.thumbnail}
          artworkImage={artworkImage}
          slotArtworkImages={canvasImages}
          slots={slots}
          imageTransform={detail?.imageTransform ?? null}
          transforms={canvasTransforms}
          activeSlotKey={ownActiveSlotKey}
          lockAspectRatio={lockAspectRatio}
          toolbarRef={toolbarRef}
          onSelectSlot={onSelectSlot}
          onDeselect={onDeselect}
          onTransformChange={onTransformChange}
          onSlotRendered={handleSlotRendered}
          onPainted={handlePainted}
        />
      )}

      {isReady && slots && (
        <div className='pointer-events-none absolute inset-0 z-1 overflow-hidden'>
          <div
            className='pointer-events-none absolute top-0 left-0 origin-top-left'
            style={{
              width: CAMPAIGN_CANVAS_SIZE,
              height: CAMPAIGN_CANVAS_SIZE,
              transform: `scale(${scale})`,
            }}
          >
            {slots.map((slot) => {
              const status = statusOf(slot);
              const isBitmapPending =
                status === 'placed' &&
                !!slot.printArea &&
                resolvePrintAreaEffectMode(slot.printArea) !== 'plain' &&
                !renderedSlots[slot.key];
              const isAwaitingPaint =
                status === 'placed' && awaitingFirstPageRef.current.has(slot.key);
              if (status === 'placed' && !isBitmapPending && !isAwaitingPaint) return null;
              const name = slot.printArea?.name || mockup.title;
              const isOpen = pickerSlotKey === slot.key;
              const isUnavailable = status === 'unavailable' || !hasPages;
              const isHeld = status === 'loading' && slot.key in shownRef.current;
              if (isHeld) return null;
              const isSlotLoading = status !== 'empty' && status !== 'unavailable';
              const isJustPicked =
                status === 'loading' && awaitingFirstPageRef.current.has(slot.key);
              if (status === 'loading' && !isJustPicked) {
                return slot.printArea ? (
                  <PendingQuad key={slot.key} slot={slot} />
                ) : (
                  <div
                    key={slot.key}
                    role='status'
                    aria-label='Loading artwork'
                    className='absolute inset-0 animate-pulse bg-(--background-neutral-medium)'
                  />
                );
              }
              return slot.printArea ? (
                <SlotAddButton
                  key={slot.key}
                  slot={slot}
                  name={name}
                  isUnavailable={isUnavailable}
                  isOpen={isOpen}
                  isLoading={isSlotLoading}
                  onOpen={openPicker}
                />
              ) : (
                <CanvasAddButton
                  key={slot.key}
                  name={name}
                  isUnavailable={isUnavailable}
                  isOpen={isOpen}
                  isLoading={isSlotLoading}
                  onOpen={() => openPicker(slot.key)}
                />
              );
            })}
            {anchorBox && (
              <div
                ref={anchorRef}
                aria-hidden='true'
                className='pointer-events-none absolute'
                style={{
                  left: anchorBox.left,
                  top: anchorBox.top,
                  width: anchorBox.width,
                  height: anchorBox.height,
                }}
              />
            )}
          </div>
        </div>
      )}

      {ownPickerSlot && hasPages && (
        <SlotPagePicker
          artworkId={artworkId}
          pages={artworkPages}
          triggerRef={isPickerOnToolbar ? toolbarBarRef : anchorRef}
          disabledPageIds={pickerDisabledPageIds}
          selectedPageId={pageIds[ownPickerSlot.key] ?? null}
          isAnchoredToToolbar={isPickerOnToolbar}
          onSelect={(pageId) => handlePickPage(ownPickerSlot.key, pageId)}
          onClose={onClosePicker}
        />
      )}

      <div className='pointer-events-none absolute inset-0 z-1 border border-(--border-neutral-light)' />

      {isDetailLoading && (
        <div
          className='absolute inset-0 z-1 animate-pulse bg-(--background-neutral-medium)'
          role='status'
          aria-label='Loading mockup'
        />
      )}
      {hasDetailError && (
        <div className='absolute inset-0 z-1 flex flex-col items-center justify-center gap-4 bg-(--background-common-surface) px-6 text-center'>
          <Text size='14' weight='semibold' color='foreground'>
            {DETAIL_ERROR_LABEL}
          </Text>
          {onRetry && (
            <Button variant='fill' color='neutral' size='small' onPress={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}
      {overflowCoverage && (
        <div className='pointer-events-none absolute inset-x-3 bottom-3 z-1 flex justify-center'>
          <div
            role='status'
            className='flex items-center gap-2 rounded-full bg-(--background-warning-subtle) px-3 py-1.5'
          >
            <AlertTriangle
              size={16}
              aria-hidden='true'
              className='shrink-0 text-(--content-warning-default)'
            />
            <span className='t12-medium text-(--content-warning-strong)'>
              {OVERFLOW_LABEL[overflowCoverage]}
            </span>
          </div>
        </div>
      )}
      {isStageMounted &&
        createPortal(
          <div
            ref={toolbarRef}
            data-preview-for={mockup.id}
            className='pointer-events-auto absolute top-0 left-0 w-max'
            style={{ display: 'none' }}
          >
            {ownActiveSlotKey ? toolbar : null}
          </div>,
          toolbarLayer,
        )}
    </div>
  );
}

function PendingQuad({ slot }: { slot: CampaignSlotArea }) {
  const polygon = slotCorners(slot)
    .map(({ x, y }) => `${x}px ${y}px`)
    .join(', ');
  return (
    <div
      role='status'
      aria-label='Loading artwork'
      className='absolute inset-0 animate-pulse bg-(--background-neutral-medium)'
      style={{ clipPath: `polygon(${polygon})` }}
    />
  );
}

export default memo(MockupPreview);
