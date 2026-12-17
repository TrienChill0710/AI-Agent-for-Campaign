'use client';

import { isSlotOfMockup } from '@makeit-pod/core/placement/model/binding';
import { useLayoutScopedPreviewValues } from '@/hooks/campaign/useLayoutScopedPreviewValues';
import classNames from 'classnames';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { optionPageId } from '@/lib/campaign/campaignPageOrder';
import Shirt from '@/assets/images/campaign/shirt.svg';
import Button from '@/components/system/Button/Button';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { CampaignArtworkTransforms } from '@makeit-pod/core/placement/model/placement';
import {
  CAMPAIGN_PAGE_PREVIEW_SIZE,
  CAMPAIGN_PAGE_THUMBNAIL_SIZE,
} from '@/constants/campaign.constants';
import { useArtworkPageOptionPreviews } from '@/hooks/campaign/useArtworkOptionPreview';
import { useArtworkPreviewSources } from '@/hooks/campaign/useArtworkPreviewSources';
import { useCampaignMockupPreview } from '@/hooks/campaign/useCampaignMockupPreview';
import { useArtworkPages } from '@/hooks/campaign/useArtworkPages';
import {
  type CampaignFirstPage,
  useCampaignSlotArtworkUrls,
} from '@/hooks/campaign/useCampaignSlotArtwork';
import {
  type CampaignSlotArtwork,
  firstArtworkPageId,
  NO_ARTWORK_PAGES,
  NO_SLOT_PAGES,
} from '@/lib/campaign/campaignSlotPages';
import type { CampaignArtworkSelection, SelectionItem } from '@/types/campaign.types';
import BuyerOptionsForm from '../option-sets/preview/BuyerOptionsForm';
import { LayoutTileThumbnailsProvider } from '../option-sets/preview/LayoutTileThumbnails';
import { OptionSourcesProvider } from '../option-sets/preview/OptionSources';
import CampaignPreviewSkeleton, { previewBlockClass } from './CampaignPreviewSkeleton';

const NO_MOCKUPS: SelectionItem[] = [];

interface MockupThumbnailProps {
  mockup: SelectionItem;
  artworkUrl: string | undefined;
  slotArtworkUrls: CampaignSlotArtwork<string>;
  transforms: CampaignArtworkTransforms;
  isSelected: boolean;
  onSelect: () => void;
}

function MockupThumbnail({
  mockup,
  artworkUrl,
  slotArtworkUrls,
  transforms,
  isSelected,
  onSelect,
}: MockupThumbnailProps) {
  const preview = useCampaignMockupPreview(
    mockup,
    artworkUrl,
    transforms,
    CAMPAIGN_PAGE_THUMBNAIL_SIZE,
    slotArtworkUrls,
  );
  const image = preview ?? mockup.thumbnail;

  return (
    <button
      type='button'
      className={classNames(
        previewBlockClass,
        'relative aspect-square cursor-pointer overflow-hidden p-0',
        isSelected
          ? 'border-2 border-(--border-primary-light-selected)'
          : 'border border-(--border-neutral-light)',
      )}
      aria-label={mockup.title}
      aria-pressed={isSelected}
      onClick={onSelect}
    >
      {image ? (
        <Image
          src={image}
          alt=''
          fill
          unoptimized
          decoding='sync'
          sizes='160px'
          className='object-cover'
        />
      ) : (
        <Shirt viewBox='0 0 263 243.645' className='h-auto w-12' aria-hidden='true' />
      )}
    </button>
  );
}

interface CampaignPreviewProps {
  selection: CampaignArtworkSelection | null;
  options: CampaignOption[];
  title: string;
  productName?: string;
  isComplete: boolean;
}

export default function CampaignPreview({
  selection,
  options,
  title,
  productName,
  isComplete,
}: CampaignPreviewProps) {
  const artwork = isComplete ? (selection?.artwork ?? null) : null;
  const transforms = isComplete ? selection?.transforms : undefined;
  const mockups = isComplete ? (selection?.mockups ?? NO_MOCKUPS) : NO_MOCKUPS;

  const [selectedMockupId, setSelectedMockupId] = useState<string | null>(null);
  const mockup = mockups.find((item) => item.id === selectedMockupId) ?? mockups[0] ?? null;

  const isReady = Boolean(artwork && mockup && transforms);
  const { pages: previewPages } = useArtworkPreviewSources(artwork?.id, isReady);
  const {
    values,
    setValue: handleValueChange,
    reset: resetValues,
  } = useLayoutScopedPreviewValues(options, previewPages);
  const [valuesOptions, setValuesOptions] = useState(options);
  if (valuesOptions !== options) {
    setValuesOptions(options);
    resetValues();
  }
  const { pages: fetchedPages, isFetched: isPagesFetched } = useArtworkPages(artwork?.id);
  const artworkPages = isPagesFetched
    ? fetchedPages
    : (selection?.artworkPages ?? NO_ARTWORK_PAGES);
  const slotPageIds = (isComplete && selection?.pageIds) || NO_SLOT_PAGES;
  const firstPageId = firstArtworkPageId(artworkPages);
  const usedPageIds = useMemo(() => {
    const ids = new Set(Object.values(slotPageIds));
    const optionPages = new Set(
      options.map((option) => optionPageId(option, artworkPages)).filter((id) => id != null),
    );
    const paintedIds = [...ids].filter((id) => id === firstPageId || optionPages.has(id));
    if (firstPageId != null && !paintedIds.includes(firstPageId)) paintedIds.push(firstPageId);
    return paintedIds;
  }, [artworkPages, firstPageId, options, slotPageIds]);
  const pageArtworkUrls = useArtworkPageOptionPreviews(previewPages, options, values, {
    pageIds: usedPageIds,
    keepBackground: true,
  });
  const artworkUrl = (firstPageId != null && pageArtworkUrls[firstPageId]) || undefined;
  const isFirstPageBoardless =
    firstPageId != null &&
    previewPages.some((page) => page.id === firstPageId && page.previewBoard === null);
  const firstPage = useMemo<CampaignFirstPage | undefined>(
    () => (isFirstPageBoardless ? { pageId: firstPageId, texture: null } : undefined),
    [firstPageId, isFirstPageBoardless],
  );
  const textureSlotArtworkUrls = useCampaignSlotArtworkUrls(
    artwork?.id,
    artworkPages,
    slotPageIds,
    artworkUrl,
    firstPage,
  );
  const slotArtworkUrls = useMemo(() => {
    const urls: Record<string, string | null | undefined> = { ...textureSlotArtworkUrls };
    for (const [slotKey, pageId] of Object.entries(slotPageIds)) {
      if (pageId !== firstPageId && pageArtworkUrls[pageId])
        urls[slotKey] = pageArtworkUrls[pageId];
    }
    return urls;
  }, [firstPageId, pageArtworkUrls, slotPageIds, textureSlotArtworkUrls]);
  const preview = useCampaignMockupPreview(
    mockup,
    artworkUrl,
    transforms,
    CAMPAIGN_PAGE_PREVIEW_SIZE,
    slotArtworkUrls,
  );
  const mainImage = preview ?? mockup?.thumbnail;
  const mockupId = mockup?.id;
  const isOnMockup = useMemo(() => {
    if (artworkPages.length < 2 || mockupId == null) return undefined;
    const pageIds = new Set(
      Object.entries(slotPageIds)
        .filter(([slotKey]) => isSlotOfMockup(slotKey, mockupId))
        .map(([, pageId]) => pageId),
    );
    return (option: CampaignOption) => {
      const pageId = optionPageId(option, artworkPages);
      return pageId != null && pageIds.has(pageId);
    };
  }, [artworkPages, mockupId, slotPageIds]);

  if (!artwork || !mockup || !transforms) return <CampaignPreviewSkeleton />;

  return (
    <div className='flex min-h-0 min-w-0 flex-1 flex-col gap-4 self-stretch overflow-y-auto px-12 pb-4'>
      <span className='t12-medium text-(--content-neutral-medium)'>Preview Your Campaign</span>
      <div className='flex items-start gap-6'>
        <div className='sticky top-0 flex min-w-0 flex-1 flex-col gap-3'>
          <div className={`${previewBlockClass} relative aspect-square w-full overflow-hidden`}>
            {mainImage ? (
              <Image
                src={mainImage}
                alt={`${title} preview on ${mockup.title}`}
                fill
                unoptimized
                decoding='sync'
                sizes='800px'
                className='object-cover'
              />
            ) : (
              <Shirt viewBox='0 0 263 243.645' className='h-auto w-3/5' aria-hidden='true' />
            )}
          </div>
          {mockups.length > 1 && (
            <div className='grid grid-cols-4 gap-3'>
              {mockups.map((item) => (
                <MockupThumbnail
                  key={item.id}
                  mockup={item}
                  artworkUrl={artworkUrl}
                  slotArtworkUrls={slotArtworkUrls}
                  transforms={transforms}
                  isSelected={item.id === mockup.id}
                  onSelect={() => setSelectedMockupId(item.id)}
                />
              ))}
            </div>
          )}
        </div>
        <div className='flex min-w-0 flex-1 flex-col gap-10'>
          <OptionSourcesProvider pages={previewPages}>
            <LayoutTileThumbnailsProvider pages={previewPages} options={options}>
              <BuyerOptionsForm
                className='gap-0'
                header={
                  <div className='flex flex-col gap-1 px-3 pb-4'>
                    <h2 className='break-words text-(--content-neutral-strong) t24-semibold'>
                      {title}
                    </h2>
                    {productName && (
                      <p className='text-(--content-neutral-medium) t16-regular'>{productName}</p>
                    )}
                  </div>
                }
                options={options}
                values={values}
                onValueChange={handleValueChange}
                isInPage={isOnMockup}
              />
            </LayoutTileThumbnailsProvider>
          </OptionSourcesProvider>
          <Button isDisabled className='h-14! w-full radius-10!'>
            Add to cart
          </Button>
        </div>
      </div>
    </div>
  );
}
