'use client';

import type React from 'react';
import MockupUploadIcon from '@/assets/images/mockup/mockup-upload.svg';
import { MOCKUP_MAX_IMAGES } from '@/constants/format.constant';
import HiddenFileInputs from '@/components/upload/HiddenFileInputs';
import type { useUpload } from '@/hooks/upload/useUpload';

type UploadHandlers = Pick<
  ReturnType<typeof useUpload>,
  | 'dragActive'
  | 'imageInputRef'
  | 'folderInputRef'
  | 'handleFileChange'
  | 'handleDrag'
  | 'handleDrop'
  | 'handleUploadImages'
>;

export default function UploadContent({
  dragActive,
  imageInputRef,
  folderInputRef,
  handleFileChange,
  handleDrag,
  handleDrop,
  handleUploadImages,
}: UploadHandlers): React.ReactElement {
  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`flex flex-col gap-2 items-center max-w-112.5 w-full transition-opacity ${
        dragActive ? 'opacity-70' : ''
      }`}
    >
      <HiddenFileInputs
        imageInputRef={imageInputRef}
        folderInputRef={folderInputRef}
        handleFileChange={handleFileChange}
      />

      <MockupUploadIcon className='w-37 shrink-0' />

      <div className='w-full'>
        <p className='text-base font-medium text-(--content-neutral-strong) text-center leading-6'>
          Drag and drop an image or folder, or{' '}
          <button
            type='button'
            onClick={handleUploadImages}
            className='text-(--content-primary-default) underline cursor-pointer font-medium hover:opacity-80 transition-opacity'
          >
            Browse
          </button>
        </p>
        <p className='text-sm font-normal text-(--content-neutral-medium) text-center leading-5 mt-2'>
          Supported files: PNG, JPG, WEBP. Max 10MB each, up to {MOCKUP_MAX_IMAGES} images per
          upload (folders included).
        </p>
      </div>
    </div>
  );
}
