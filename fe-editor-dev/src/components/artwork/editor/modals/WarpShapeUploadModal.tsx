'use client';

import { X } from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import { ShapeUploadError } from './shapeUploadError';
import UploadIllustration from '@/assets/images/mockup/mockup-upload.svg';
import {
  acceptFor,
  extensionOf,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';

const MAX_PNG_SIZE = 5 * 1024 * 1024;
const MAX_SVG_SIZE = 1 * 1024 * 1024;

const EXAMPLES: Array<{ imageSrc: string; uploadSrc: string; name: string }> = [
  {
    // Preview = the stylized mockup; the real image is what gets uploaded so
    // the traced outline matches the actual product shape.
    imageSrc: '/images/artwork/speical-text/modal-shape-example-1.png',
    uploadSrc: '/images/artwork/speical-text/real-modal-shape-example-1.png',
    name: 'real-modal-shape-example-1.png',
  },
  {
    imageSrc: '/images/artwork/speical-text/modal-shape-example-2.png',
    uploadSrc: '/images/artwork/speical-text/real-modal-shape-example-2.png',
    name: 'real-modal-shape-example-2.png',
  },
];

async function validateFile(file: File): Promise<string | null> {
  // EC-17: only PNG (transparent) and SVG are supported. EC-18: PNG max 5MB, SVG max 1MB.
  const maxSize = extensionOf(file.name) === 'svg' ? MAX_SVG_SIZE : MAX_PNG_SIZE;
  const reason = await validateUploadFile('shape', file, { maxSize });
  if (reason === 'format') return 'Shape upload requires a PNG or SVG file.';
  if (reason === 'size') return 'File size exceeds the limit (1MB for SVG, 5MB for PNG).';
  return reason ? uploadRejectionMessage('shape', reason) : null;
}

export interface WarpShapeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File) => void | Promise<void>;
}

export default function WarpShapeUploadModal({
  isOpen,
  onClose,
  onUpload,
}: WarpShapeUploadModalProps): React.ReactElement {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsProcessing(false);
      setIsDragging(false);
      setError(null);
    }
  }, [isOpen]);

  const runUpload = async (file: File) => {
    setError(null);
    setIsProcessing(true);
    try {
      await onUpload(file);
      onClose();
    } catch (uploadError) {
      setIsProcessing(false);
      setError(
        uploadError instanceof ShapeUploadError
          ? uploadError.message
          : 'Something went wrong. Please try again.',
      );
    }
  };

  const handleFile = async (file: File) => {
    const validationError = await validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    void runUpload(file);
  };

  // const handleExample = async (example: { imageSrc: string; uploadSrc: string; name: string }) => {
  //   setError(null);
  //   setIsProcessing(true);
  //   try {
  //     const response = await fetch(example.uploadSrc);
  //     const blob = await response.blob();
  //     await onUpload(new File([blob], example.name, { type: blob.type || 'image/png' }));
  //     onClose();
  //   } catch {
  //     setIsProcessing(false);
  //     setError('Something went wrong. Please try again.');
  //   }
  // };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isProcessing) onClose();
      }}
      width={524}
      isDismissable={!isProcessing}
    >
      <Dialog.Content aria-label='Upload image'>
        <div data-panel className='contents'>
          <div className='flex items-center justify-between px-6 pt-6 pb-4'>
            <h2 className='t20-semibold text-(--content-neutral-strong)'>Upload image</h2>
            <IconButton
              size='24'
              icon={<X size={16} />}
              onPress={onClose}
              isDisabled={isProcessing}
              aria-label='Close'
            />
          </div>

          {isProcessing ? (
            <div className='px-6 pb-6'>
              <div className='flex h-48 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-(--border-neutral-light)'>
                <div
                  className='h-8 w-8 animate-spin rounded-full border-3 border-(--border-neutral-medium) border-t-(--content-neutral-medium)'
                  aria-hidden='true'
                />
                <span className='t14-regular text-(--content-neutral-medium)'>Loading</span>
              </div>
            </div>
          ) : (
            <div className='flex flex-col gap-4 px-6 pb-6'>
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  const file = event.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-6 py-13.5 transition-colors ${
                  isDragging
                    ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
                    : 'border-(--border-neutral-light)'
                }`}
              >
                <UploadIllustration className='h-20 w-20' />
                <div className='flex flex-col items-center gap-1.5'>
                  <p className='t14-medium text-(--content-neutral-strong)'>
                    Drag and drop an image, or{' '}
                    <button
                      type='button'
                      onClick={() => fileInputRef.current?.click()}
                      className='t14-medium cursor-pointer text-(--content-primary-default) hover:underline'
                    >
                      Browse
                    </button>
                  </p>
                  <p className='t14-regular text-(--content-neutral-light)'>
                    Supported files: SVG, PNG. Max: 1MB for SVG, 5MB for PNG.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept={acceptFor('shape')}
                  className='sr-only'
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) handleFile(file);
                  }}
                />
              </div>

              {error ? (
                <p className='t12-regular text-(--content-danger-default)'>{error}</p>
              ) : null}

              <div className='flex flex-col gap-4'>
                <span className='t12-regular text-(--content-neutral-strong)'>
                  Shape you should use
                </span>
                <div className='flex gap-2'>
                  {EXAMPLES.map((example) => (
                    <button
                      key={example.name}
                      type='button'
                      // onClick={() => handleExample(example)}
                      aria-label={`Use ${example.name}`}
                      className='relative h-24 flex-1 overflow-hidden rounded-lg border border-(--border-neutral-light) transition-colors'
                    >
                      <Image
                        src={example.imageSrc}
                        alt=''
                        fill
                        sizes='160px'
                        className='object-cover'
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
