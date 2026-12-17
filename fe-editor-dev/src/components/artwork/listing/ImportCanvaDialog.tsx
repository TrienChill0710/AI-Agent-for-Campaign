'use client';

import { X } from 'lucide-react';
import Image from 'next/image';
import type { RefObject } from 'react';
import { Heading } from 'react-aria-components';
import CanvaLogo from '@/assets/images/artwork/canva-logo.png';
import NoResultIllustration from '@/assets/images/common/no-result.svg';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import SearchField from '@/components/system/SearchField/SearchField';
import type {
  CanvaConnectionStatus,
  ParsedCanvaDesign,
} from '@/hooks/artwork/listing/useImportCanva';
import type { CanvaDesignListItemDto } from '@/lib/api/types.gen';
import type { ImportLayerItem, ImportLayerTargetId } from '@/utils/artworkImport.util';
import ImportLayerPicker, { ImportLayersButton, ImportSourceSummary } from './ImportLayerPicker';

const DESIGN_SKELETON_COUNT = 10;

interface ImportCanvaDialogProps {
  isOpen: boolean;
  connectionStatus: CanvaConnectionStatus;
  designs: ReadonlyArray<CanvaDesignListItemDto>;
  isLoadingDesigns: boolean;
  isDesignsError: boolean;
  isFetchingNextPage: boolean;
  loadMoreRef: RefObject<HTMLDivElement | null>;
  searchText: string;
  hasSearchQuery: boolean;
  preparingDesignId: string | null;
  parsedDesign: ParsedCanvaDesign | null;
  isImporting: boolean;
  layerSearchText: string;
  filteredLayers: ReadonlyArray<ImportLayerItem>;
  selectedLayerIds: Set<number>;
  layerTargetTypes: Record<number, ImportLayerTargetId>;
  selectedLayerCount: number;
  hasUnresolvedTargetType: boolean;
  areAllVisibleLayersSelected: boolean;
  isSomeVisibleLayerSelected: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSearchTextChange: (value: string) => void;
  onConnect: () => void;
  onSelectDesign: (design: CanvaDesignListItemDto) => void;
  onChangeDesign: () => void;
  onLayerSearchTextChange: (value: string) => void;
  onLayerSelectionChange: (layerId: number, isSelected: boolean) => void;
  onSelectAllVisibleLayers: (isSelected: boolean) => void;
  onLayerTargetTypeChange: (layerId: number, value: ImportLayerTargetId) => void;
  onImportLayers: () => void;
}

function Spinner({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <div
      className={`${className} animate-spin rounded-full border-3 border-(--border-neutral-medium) border-t-(--content-neutral-medium)`}
      aria-hidden='true'
    />
  );
}

function DesignCardSkeleton() {
  return (
    <div className='flex animate-pulse flex-col items-center gap-4' aria-hidden='true'>
      <div className='aspect-square w-full rounded-2xl bg-(--background-neutral-medium)' />
      <div className='h-4 w-3/5 self-start rounded-md bg-(--background-neutral-medium)' />
    </div>
  );
}

interface DesignCardProps {
  design: CanvaDesignListItemDto;
  isPreparing: boolean;
  isDisabled: boolean;
  onSelect: (design: CanvaDesignListItemDto) => void;
}

function DesignCard({ design, isPreparing, isDisabled, onSelect }: DesignCardProps) {
  return (
    <button
      type='button'
      className='group flex min-w-0 cursor-pointer flex-col items-center gap-4 border-none bg-transparent p-0 text-left disabled:cursor-default'
      onClick={() => onSelect(design)}
      disabled={isDisabled}
      aria-busy={isPreparing}
    >
      <div className='relative aspect-square w-full rounded-2xl group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-(--border-primary-default)'>
        <div className='h-full w-full overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-neutral-light) p-4'>
          {design.thumbnailUrl ? (
            <div className='relative h-full w-full'>
              <Image
                src={design.thumbnailUrl}
                alt=''
                fill
                unoptimized
                sizes='207px'
                className='pointer-events-none object-contain'
              />
            </div>
          ) : null}
        </div>
        <div
          className={`absolute inset-0 flex items-center justify-center rounded-2xl bg-(--base-overlay-black-alpha-200) transition-opacity ${
            isPreparing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          aria-hidden='true'
        >
          {isPreparing ? <Spinner /> : null}
        </div>
      </div>
      <p className='m-0 w-full truncate t16-medium text-(--content-neutral-strong)'>
        {design.name}
      </p>
    </button>
  );
}

function formatPageCount(pageCount: number | null) {
  if (pageCount === null) {
    return null;
  }

  return `${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`;
}

export default function ImportCanvaDialog({
  isOpen,
  connectionStatus,
  designs,
  isLoadingDesigns,
  isDesignsError,
  isFetchingNextPage,
  loadMoreRef,
  searchText,
  hasSearchQuery,
  preparingDesignId,
  parsedDesign,
  isImporting,
  layerSearchText,
  filteredLayers,
  selectedLayerIds,
  layerTargetTypes,
  selectedLayerCount,
  hasUnresolvedTargetType,
  areAllVisibleLayersSelected,
  isSomeVisibleLayerSelected,
  onOpenChange,
  onSearchTextChange,
  onConnect,
  onSelectDesign,
  onChangeDesign,
  onLayerSearchTextChange,
  onLayerSelectionChange,
  onSelectAllVisibleLayers,
  onLayerTargetTypeChange,
  onImportLayers,
}: ImportCanvaDialogProps) {
  const isConnected = connectionStatus === 'connected';

  const renderDesignList = () => {
    if (connectionStatus === 'checking') {
      return (
        <div
          className='flex flex-1 items-center justify-center'
          role='status'
          aria-label='Checking Canva connection'
        >
          <Spinner />
        </div>
      );
    }

    if (connectionStatus === 'connecting') {
      return (
        <div className='flex flex-1 flex-col items-center justify-center gap-4' role='status'>
          <Spinner />
          <p className='m-0 text-center t14-medium text-(--content-neutral-medium)'>
            Finish connecting your Canva account in the popup window.
          </p>
        </div>
      );
    }

    if (connectionStatus === 'disconnected') {
      return (
        <div className='flex flex-1 flex-col items-center justify-center gap-4'>
          <Image
            src={CanvaLogo}
            alt=''
            width={88}
            height={88}
            className='height-88 width-88 shrink-0'
          />
          <p className='m-0 text-center t16-medium text-(--content-neutral-strong)'>
            Connect your Canva account to import designs
          </p>
          <Button variant='fill' color='primary' size='medium' onPress={onConnect}>
            Connect Canva
          </Button>
        </div>
      );
    }

    if (isLoadingDesigns) {
      return (
        <div
          className='grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5'
          role='status'
          aria-label='Loading Canva designs'
        >
          {Array.from({ length: DESIGN_SKELETON_COUNT }, (_, index) => (
            <DesignCardSkeleton key={index} />
          ))}
        </div>
      );
    }

    if (isDesignsError) {
      return (
        <div className='flex flex-1 items-center justify-center text-center t14-regular text-(--content-neutral-medium)'>
          Failed to load designs.
        </div>
      );
    }

    if (designs.length === 0) {
      return hasSearchQuery ? (
        <div className='flex flex-1 flex-col items-center justify-center gap-2'>
          <div className='flex height-88 width-88 items-center justify-center'>
            <NoResultIllustration
              className='height-88 width-88 shrink-0'
              viewBox='0 0 148 170'
              preserveAspectRatio='xMidYMid meet'
            />
          </div>
          <p className='m-0 text-center t14-medium text-(--content-neutral-strong)'>
            No result found
          </p>
        </div>
      ) : (
        <div className='flex flex-1 items-center justify-center text-center t14-regular text-(--content-neutral-medium)'>
          No designs found in your Canva account.
        </div>
      );
    }

    return (
      <>
        <div className='grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5'>
          {designs.map((design) => (
            <DesignCard
              key={design.id}
              design={design}
              isPreparing={preparingDesignId === design.id}
              isDisabled={preparingDesignId !== null}
              onSelect={onSelectDesign}
            />
          ))}
        </div>
        <div ref={loadMoreRef} className='h-px w-full shrink-0' aria-hidden='true' />
        {isFetchingNextPage ? (
          <div className='flex items-center justify-center py-4'>
            <div className='h-6 w-6 animate-spin rounded-full border-3 border-(--content-primary-default) border-t-transparent' />
          </div>
        ) : null}
      </>
    );
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      modalClassName={
        parsedDesign
          ? 'w-[min(550px,calc(100vw-48px))] rounded-xl' // design-allow-arbitrary: responsive modal width 550px with 24px gutters
          : 'h-[769px] w-[min(1180px,calc(100vw-32px))] rounded-xl' // design-allow-arbitrary: 1180x769 full-page modal, matches Figma
      }
    >
      <Dialog.Content>
        <div
          className={`flex h-20 shrink-0 items-center gap-6 pl-6 pr-2 py-4 ${
            parsedDesign ? '' : 'border-b border-(--border-neutral-light)'
          }`}
        >
          <Heading
            slot='title'
            level={2}
            className='t24-semibold m-0 min-w-0 flex-1 truncate text-(--content-neutral-strong)'
          >
            {parsedDesign ? 'Import layers from Canva' : 'Select design'}
          </Heading>
          {!parsedDesign ? (
            <SearchField
              aria-label='Search Canva designs'
              placeholder='Search design...'
              value={searchText}
              onChange={onSearchTextChange}
              isDisabled={!isConnected}
              className='h-9! w-125! max-w-9/20'
            />
          ) : null}
          <IconButton
            size='48'
            icon={<X size={24} />}
            aria-label='Close'
            onPress={() => onOpenChange(false)}
          />
        </div>
        {parsedDesign ? (
          <Dialog.Body className='flex flex-col gap-4 px-6 pb-6 pt-0'>
            <ImportSourceSummary
              icon={
                <Image
                  src={CanvaLogo}
                  alt=''
                  width={44}
                  height={44}
                  className='h-11 w-11 shrink-0'
                />
              }
              title={parsedDesign.designName}
              subtitle={formatPageCount(parsedDesign.pageCount)}
              actionLabel='Change design'
              isActionDisabled={isImporting}
              onAction={onChangeDesign}
            />

            <ImportLayerPicker
              layers={filteredLayers}
              searchText={layerSearchText}
              searchAriaLabel='Search Canva layers'
              emptyMessage='No supported layers found.'
              selectedLayerIds={selectedLayerIds}
              layerTargetTypes={layerTargetTypes}
              areAllVisibleLayersSelected={areAllVisibleLayersSelected}
              isSomeVisibleLayerSelected={isSomeVisibleLayerSelected}
              isImporting={isImporting}
              onSearchTextChange={onLayerSearchTextChange}
              onLayerSelectionChange={onLayerSelectionChange}
              onSelectAllVisibleLayers={onSelectAllVisibleLayers}
              onLayerTargetTypeChange={onLayerTargetTypeChange}
            />

            <ImportLayersButton
              selectedLayerCount={selectedLayerCount}
              isImporting={isImporting}
              isDisabled={selectedLayerCount === 0 || hasUnresolvedTargetType || isImporting}
              onPress={onImportLayers}
            />
          </Dialog.Body>
        ) : (
          <Dialog.Body className='flex flex-col px-6 pb-6 pt-6'>{renderDesignList()}</Dialog.Body>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
