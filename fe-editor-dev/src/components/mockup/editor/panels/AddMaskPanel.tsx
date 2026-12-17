'use client';

import Image from 'next/image';
import type React from 'react';
import { useCallback, useRef } from 'react';
import { X, Upload } from 'lucide-react';
import { useMockupEditorStore } from '@/stores/mockup';
import Tabs, { MITabList, MITab, MITabPanel } from '@/components/system/Tabs/Tabs';
import Button from '@/components/system/Button/Button';
import InfiniteScroll from '@/components/common/InfiniteScroll';
import { ACCEPTED_IMAGE_WITH_EXTENSIONS } from '@/constants/format.constant';
import { MaskShapeCard } from './MaskShapeCard';
import { useMaskOperations } from '@/hooks/editor/useMaskOperations';
import PsdIcon from '@/assets/icons/masks/PsdIcon';
import ImageUpdateIcon from '@/assets/icons/masks/ImageUpdateIcon';

interface AddMaskPanelProps {
  onClose: () => void;
}

export const AddMaskPanel: React.FC<AddMaskPanelProps> = ({ onClose }) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const psdInputRef = useRef<HTMLInputElement>(null);

  const {
    shapes,
    shapesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    images,
    imagesLoading,
    fetchNextImagePage,
    hasNextImagePage,
    isFetchingNextImagePage,
    psds,
    psdsLoading,
    fetchNextPsdPage,
    hasNextPsdPage,
    isFetchingNextPsdPage,
    imageUploading,
    psdUploading,
    selectedPrintArea,
    handleShapeApply,
    handleImageApply,
    handlePsdApply,
    handleFileUpload,
  } = useMaskOperations();

  const createFileChangeHandler = useCallback(
    (type: 'image' | 'PSD_file') => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFileUpload(file, type);
      e.target.value = '';
    },
    [handleFileUpload],
  );

  const handleClose = () => {
    useMockupEditorStore.setState({ activeLeftPanelTab: 'layer', previewMask: null });
    onClose();
  };

  const renderLoadingSpinner = () => (
    <div className='flex items-center justify-center py-8'>
      <div className='animate-spin w-6 h-6 border-3 border-(--content-primary-default) border-t-transparent rounded-full' />
    </div>
  );

  const renderMaskGrid = (
    items: Array<{ id: number; value: string; type: string; name: string }>,
    fetchNext: () => void,
    hasNext: boolean | undefined,
    isFetchingNext: boolean,
    onApply: (item: { id: number; value: string; type: string; name: string }) => void,
  ) => (
    <InfiniteScroll
      hasNextPage={hasNext ?? false}
      isFetchingNextPage={isFetchingNext}
      fetchNextPage={fetchNext}
      className='max-h-90'
    >
      <div className='flex flex-col gap-2'>
        {Array.from({ length: Math.ceil(items.length / 2) }).map((_, rowIdx) => (
          <div key={rowIdx} className='flex gap-2'>
            {items.slice(rowIdx * 2, rowIdx * 2 + 2).map((item) => (
              <MaskShapeCard
                key={item.id}
                image={item.value}
                name={item.name}
                isActive={!!selectedPrintArea?.masks?.some((m) => m.id === String(item.id))}
                onApply={() => onApply(item)}
                onHoverStart={() =>
                  useMockupEditorStore.setState({
                    previewMask: {
                      id: `preview-${item.id}`,
                      name: item.name,
                      type: item.type as 'shape' | 'image' | 'PSD_file',
                      src: item.value,
                    },
                  })
                }
                onHoverEnd={() => useMockupEditorStore.setState({ previewMask: null })}
              />
            ))}
          </div>
        ))}
      </div>
    </InfiniteScroll>
  );

  const renderTabContent = ({
    items,
    loading,
    uploading,
    inputRef,
    accept,
    type,
    fetchNext,
    hasNext,
    isFetchingNext,
    onApply,
    emptyPlaceholder,
    uploadLabel,
  }: {
    items: Array<{ id: number; value: string; type: string; name: string }>;
    loading: boolean;
    uploading: boolean;
    inputRef: React.RefObject<HTMLInputElement | null>;
    accept: string;
    type: 'image' | 'PSD_file';
    fetchNext: () => void;
    hasNext: boolean | undefined;
    isFetchingNext: boolean;
    onApply: (item: { id: number; value: string; type: string; name: string }) => void;
    emptyPlaceholder: React.ReactNode;
    uploadLabel?: string;
  }) => {
    if (loading) return renderLoadingSpinner();

    const hasData = items.length > 0;

    return (
      <div
        className={`flex flex-col items-center gap-4 justify-center text-center ${hasData ? '' : 'py-12'}`}
      >
        {hasData
          ? renderMaskGrid(items, fetchNext, hasNext, isFetchingNext, onApply)
          : emptyPlaceholder}
        {uploadLabel && <div className='text-xs font-semibold text-gray-600'>{uploadLabel}</div>}
        <Button
          className='m-auto'
          variant='fill'
          color='neutral'
          size='small'
          icon='left'
          iconElement={<Upload size={16} />}
          isDisabled={uploading}
          onPress={() => inputRef.current?.click()}
        >
          {uploading ? 'Uploading...' : 'Upload'}
        </Button>
        <input
          ref={inputRef}
          type='file'
          accept={accept}
          className='hidden'
          onChange={createFileChangeHandler(type)}
        />
      </div>
    );
  };

  const renderShapeTab = () => {
    if (shapesLoading) return renderLoadingSpinner();

    if (shapes.length === 0) {
      return (
        <div className='flex flex-col items-center justify-center gap-3 py-12 text-center'>
          <Image src='/images/mockup/no-result.png' alt='No results' width={148} height={148} />
          <p className='text-xs font-semibold text-gray-600'>No mask shapes available</p>
        </div>
      );
    }

    return renderMaskGrid(shapes, fetchNextPage, hasNextPage, isFetchingNextPage, handleShapeApply);
  };

  return (
    <div className='w-65 h-(--height-panel-inset) bg-(--background-common-surface) border border-(--border-neutral-light) rounded-2xl overflow-y-auto flex flex-col'>
      <Tabs
        defaultSelectedKey='shape'
        className='gap-0!'
        onSelectionChange={() => useMockupEditorStore.setState({ previewMask: null })}
      >
        <div className='flex flex-col gap-4 border-b border-(--border-neutral-light) px-3.75 py-4.75'>
          <div className='flex h-6 items-center justify-between gap-4'>
            <span className='t12-semibold truncate text-(--content-neutral-medium)'>
              String value
            </span>
            <button
              type='button'
              onClick={handleClose}
              aria-label='close'
              className='flex size-6 shrink-0 cursor-pointer items-center justify-center transition-opacity hover:opacity-70'
            >
              <X size={16} className='text-(--content-neutral-medium)' />
            </button>
          </div>
          <MITabList className='p-0.75!'>
            <MITab id='shape' className='t12-medium! w-17 text-center'>
              Shape
            </MITab>
            <MITab id='image' className='t12-medium! w-17 text-center'>
              Image
            </MITab>
            <MITab id='psd' className='t12-medium! w-17 text-center'>
              PSD
            </MITab>
          </MITabList>
        </div>

        <div className='px-3.75 py-5'>
          <MITabPanel id='shape'>{renderShapeTab()}</MITabPanel>
          <MITabPanel id='image'>
            {renderTabContent({
              items: images,
              loading: imagesLoading,
              uploading: imageUploading,
              inputRef: imageInputRef,
              accept: ACCEPTED_IMAGE_WITH_EXTENSIONS,
              type: 'image',
              fetchNext: fetchNextImagePage,
              hasNext: hasNextImagePage,
              isFetchingNext: isFetchingNextImagePage,
              onApply: handleImageApply,
              emptyPlaceholder: <ImageUpdateIcon />,
              uploadLabel: 'Upload an image to use as a mask',
            })}
          </MITabPanel>
          <MITabPanel id='psd'>
            {renderTabContent({
              items: psds,
              loading: psdsLoading,
              uploading: psdUploading,
              inputRef: psdInputRef,
              accept: '.psd,image/vnd.adobe.photoshop',
              type: 'PSD_file',
              fetchNext: fetchNextPsdPage,
              hasNext: hasNextPsdPage,
              isFetchingNext: isFetchingNextPsdPage,
              onApply: handlePsdApply,
              emptyPlaceholder: <PsdIcon className='mx-auto mb-2' />,
              uploadLabel: 'Upload a PSD file to use as a mask',
            })}
          </MITabPanel>
        </div>
      </Tabs>
    </div>
  );
};
