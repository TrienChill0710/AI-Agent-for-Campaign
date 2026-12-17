'use client';

import { X } from 'lucide-react';
import type { ChangeEventHandler, DragEventHandler, RefObject } from 'react';
import { Heading } from 'react-aria-components';
import ImportPsdIllustration from '@/assets/images/artwork/import-psd.svg';
import LightbulbIllustration from '@/assets/images/artwork/Lightbulb.svg';
import PsdFileIcon from '@/assets/images/artwork/psd.svg';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import type { ParsedPsdFile } from '@/hooks/artwork/listing/useImportPsd';
import type { ImportLayerItem, ImportLayerTargetId } from '@/utils/artworkImport.util';
import ImportLayerPicker, { ImportLayersButton, ImportSourceSummary } from './ImportLayerPicker';

interface ImportPsdDialogProps {
  isOpen: boolean;
  isDragging: boolean;
  isUploading: boolean;
  isImporting: boolean;
  hiddenInputRef: RefObject<HTMLInputElement | null>;
  selectedFileName: string | null;
  parsedPsd: ParsedPsdFile | null;
  searchText: string;
  filteredLayers: ReadonlyArray<ImportLayerItem>;
  selectedLayerIds: Set<number>;
  layerTargetTypes: Record<number, ImportLayerTargetId>;
  selectedLayerCount: number;
  hasUnresolvedTargetType: boolean;
  areAllVisibleLayersSelected: boolean;
  isSomeVisibleLayerSelected: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onBrowse: () => void;
  onFileChange: ChangeEventHandler<HTMLInputElement>;
  onDragOver: DragEventHandler<HTMLDivElement>;
  onDragLeave: DragEventHandler<HTMLDivElement>;
  onDrop: DragEventHandler<HTMLDivElement>;
  onSearchTextChange: (value: string) => void;
  onLayerSelectionChange: (layerId: number, isSelected: boolean) => void;
  onSelectAllVisibleLayers: (isSelected: boolean) => void;
  onLayerTargetTypeChange: (layerId: number, value: ImportLayerTargetId) => void;
  onImportLayers: () => void;
}

function formatFileSize(fileSize: number) {
  if (fileSize < 1024 * 1024) {
    return `${(fileSize / 1024).toFixed(1)} KB`;
  }

  if (fileSize < 1024 * 1024 * 1024) {
    return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(fileSize / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export default function ImportPsdDialog({
  isOpen,
  isDragging,
  isUploading,
  isImporting,
  hiddenInputRef,
  selectedFileName,
  parsedPsd,
  searchText,
  filteredLayers,
  selectedLayerIds,
  layerTargetTypes,
  selectedLayerCount,
  hasUnresolvedTargetType,
  areAllVisibleLayersSelected,
  isSomeVisibleLayerSelected,
  onOpenChange,
  onBrowse,
  onFileChange,
  onDragOver,
  onDragLeave,
  onDrop,
  onSearchTextChange,
  onLayerSelectionChange,
  onSelectAllVisibleLayers,
  onLayerTargetTypeChange,
  onImportLayers,
}: ImportPsdDialogProps) {
  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      isDismissable
      modalClassName='w-[min(550px,calc(100vw-48px))] rounded-xl' // design-allow-arbitrary: responsive modal width 550px with 24px gutters
    >
      <Dialog.Content>
        <div className='flex h-20 items-center gap-6 pl-6 pr-2 py-4'>
          <Heading
            slot='title'
            level={2}
            className='t24-semibold m-0 flex-1 text-(--content-neutral-strong)'
          >
            {parsedPsd ? 'Import layers from PSD' : 'Import PSD'}
          </Heading>
          <IconButton
            size='48'
            icon={<X size={24} />}
            aria-label='Close'
            onPress={() => handleOpenChange(false)}
          />
        </div>
        <Dialog.Body className='flex flex-col gap-4 px-6 pb-6 pt-0'>
          {parsedPsd ? (
            <>
              <ImportSourceSummary
                icon={
                  <PsdFileIcon
                    className='h-11 w-11 shrink-0'
                    aria-hidden='true'
                    focusable='false'
                  />
                }
                title={parsedPsd.fileName}
                subtitle={formatFileSize(parsedPsd.fileSize)}
                actionLabel='Change file'
                isActionDisabled={isUploading || isImporting}
                onAction={onBrowse}
              />

              <ImportLayerPicker
                layers={filteredLayers}
                searchText={searchText}
                searchAriaLabel='Search PSD layers'
                emptyMessage='No supported layers found.'
                selectedLayerIds={selectedLayerIds}
                layerTargetTypes={layerTargetTypes}
                areAllVisibleLayersSelected={areAllVisibleLayersSelected}
                isSomeVisibleLayerSelected={isSomeVisibleLayerSelected}
                isImporting={isImporting}
                onSearchTextChange={onSearchTextChange}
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
            </>
          ) : (
            <>
              <div
                className={`flex min-h-(--min-height-psd-dropzone) items-start justify-center rounded-xl border border-dashed px-0 py-22 transition-colors ${
                  isDragging
                    ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
                    : 'border-(--border-neutral-medium)'
                }`}
                onDragOver={isUploading ? undefined : onDragOver}
                onDragLeave={isUploading ? undefined : onDragLeave}
                onDrop={isUploading ? undefined : onDrop}
                aria-busy={isUploading}
              >
                {isUploading ? (
                  <div
                    className='flex w-full max-width-450 min-height-262 items-center justify-center'
                    role='status'
                    aria-label={
                      selectedFileName ? `Importing ${selectedFileName}` : 'Importing PSD'
                    }
                  >
                    <div
                      className='h-8 w-8 animate-spin rounded-full border-3 border-(--border-neutral-medium) border-t-(--content-neutral-medium)'
                      aria-hidden='true'
                    />
                  </div>
                ) : (
                  <div className='flex w-full max-width-450 flex-col items-center gap-2'>
                    <ImportPsdIllustration
                      className='h-[148px] w-[148px] shrink-0' // design-allow-arbitrary: 148px illustration size
                      aria-hidden='true'
                      focusable='false'
                    />
                    <div className='flex flex-wrap items-start justify-center gap-1.5 text-center t16-medium text-(--content-neutral-strong)'>
                      <span>Drag and drop your PSD file here, or</span>
                      <button
                        type='button'
                        className='cursor-pointer border-none bg-transparent p-0 t16-medium text-(--content-primary-default) transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
                        onClick={onBrowse}
                        disabled={isUploading}
                      >
                        Browse
                      </button>
                    </div>
                    <p className='m-0 text-center t14-regular text-(--content-neutral-medium)'>
                      Supported file: PSD. Maximum file size: 50MB
                    </p>
                    {selectedFileName && (
                      <p className='m-0 text-center t14-medium text-(--content-primary-default)'>
                        {`Selected: ${selectedFileName}`}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className='flex gap-2.5 rounded-xl bg-(--background-primary-subtle) p-4'>
                <LightbulbIllustration
                  className='h-8 w-8 shrink-0'
                  aria-hidden='true'
                  focusable='false'
                />
                <p className='m-0 flex-1 t14-medium text-(--content-neutral-medium)'>
                  To ensure the best PSD setup,{' '}
                  <span className='text-(--content-primary-default)'>check the guidelines</span> or{' '}
                  <span className='text-(--content-primary-default)'>download</span> a sample
                  template before uploading.
                </p>
              </div>
            </>
          )}
          <input
            ref={hiddenInputRef}
            type='file'
            accept='.psd'
            hidden
            onChange={onFileChange}
            disabled={isUploading || isImporting}
          />
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}
