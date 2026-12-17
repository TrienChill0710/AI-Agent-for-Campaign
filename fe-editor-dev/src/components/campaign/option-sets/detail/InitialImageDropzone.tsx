'use client';

import classNames from 'classnames';
import { LoaderCircle } from 'lucide-react';
import Image from 'next/image';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { Button as RACButton } from 'react-aria-components';
import { toast } from 'sonner';
import UploadImage from '@/assets/images/campaign/upload_image.svg';
import Button from '@/components/system/Button/Button';
import { ACCEPTED_IMAGE_INPUT } from '@/constants/format.constant';
import { createFileValidator } from '@/utils/fileValidation.util';

const validateImageFile = createFileValidator({ typeLabel: 'PNG, JPG or WEBP' });

interface InitialImageDropzoneProps {
  image: string | null;
  isUploading: boolean;
  onUpload: (file: File) => void;
}

export default function InitialImageDropzone({
  image,
  isUploading,
  onUpload,
}: InitialImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    onUpload(file);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const openFilePicker = () => inputRef.current?.click();

  const fileInput = (
    <input
      ref={inputRef}
      type='file'
      accept={ACCEPTED_IMAGE_INPUT}
      className='hidden'
      onChange={handleChange}
    />
  );

  if (isUploading) {
    return (
      <div className='flex h-24 w-full items-center justify-center rounded-xl border border-dashed border-(--border-neutral-medium) p-1'>
        <LoaderCircle
          size={32}
          className='animate-spin text-(--content-neutral-light)'
          aria-label='Uploading image'
        />
      </div>
    );
  }

  if (image) {
    return (
      <div className='group relative flex h-24 w-full items-center gap-3 overflow-hidden rounded-xl border border-(--border-neutral-light) p-2'>
        <div className='relative h-full min-w-0 flex-1 overflow-hidden radius-10'>
          <Image src={image} alt='' fill unoptimized sizes='356px' className='object-contain' />
        </div>
        <div className='absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100'>
          <Button variant='fill' color='primary' size='small' onPress={openFilePicker}>
            Replace image
          </Button>
        </div>
        {fileInput}
      </div>
    );
  }

  return (
    <div
      className={classNames(
        'flex w-full items-center gap-3 rounded-xl border border-dashed px-4 py-3 transition-colors',
        isDragging
          ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
          : 'border-(--border-neutral-medium)',
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <UploadImage className='size-18 shrink-0' aria-hidden='true' focusable='false' />
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <p className='flex flex-wrap items-center gap-1 text-(--content-neutral-strong) t12-medium'>
          Drag and drop your image here, or
          <RACButton
            className='cursor-pointer text-(--content-primary-default) t12-medium'
            onPress={openFilePicker}
          >
            Browse
          </RACButton>
        </p>
        <p className='text-(--content-neutral-medium) t12-regular'>Maximum file size: 5MB</p>
      </div>
      {fileInput}
    </div>
  );
}
