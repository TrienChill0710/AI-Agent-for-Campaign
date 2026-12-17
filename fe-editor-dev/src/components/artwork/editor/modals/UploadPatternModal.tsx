'use client';

import { X } from 'lucide-react';
import Image, { type StaticImageData } from 'next/image';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import toast from '@/components/system/Toast/Toast';
import UploadIllustration from '@/assets/images/mockup/mockup-upload.svg';
import patternExample1 from '@/assets/images/artwork/pattern-example-1.png';
import patternExample2 from '@/assets/images/artwork/pattern-example-2.png';
import patternExample3 from '@/assets/images/artwork/pattern-example-3.png';
import {
  acceptFor,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';

const PATTERN_UPLOAD = { extensions: ['svg', 'png', 'jpg', 'jpeg'] };
const WITH_WEBP_UPLOAD = { extensions: [...PATTERN_UPLOAD.extensions, 'webp'] };
const MULTIPLE_FILES_MESSAGE =
  'Only 1 image can be uploaded at a time. Please drag a single image.';

const EXAMPLES: Array<{ image: StaticImageData; name: string }> = [
  { image: patternExample1, name: 'pattern-example-1.png' },
  { image: patternExample2, name: 'pattern-example-2.png' },
  { image: patternExample3, name: 'pattern-example-3.png' },
];

const validateFile = async (file: File, withWebp: boolean): Promise<string | null> => {
  const constraint = withWebp ? WITH_WEBP_UPLOAD : PATTERN_UPLOAD;
  const reason = await validateUploadFile('pattern', file, constraint);
  if (reason === 'format') {
    return `Unsupported file type. Use SVG, PNG${withWebp ? ', JPG or WebP' : ' or JPG'}.`;
  }
  if (reason === 'size') return 'File is too large. Max 10MB.';
  return reason ? uploadRejectionMessage('pattern', reason, constraint) : null;
};

export interface UploadPatternModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File) => void | Promise<void>;
  title?: string;
  withWebp?: boolean;
  showExamples?: boolean;
}

export default function UploadPatternModal({
  isOpen,
  onClose,
  onUpload,
  title = 'Upload pattern',
  withWebp = false,
  showExamples = true,
}: UploadPatternModalProps): React.ReactElement {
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
      const message = (uploadError as { message?: unknown } | null)?.message;
      setError(
        typeof message === 'string' && message
          ? message
          : 'Something went wrong. Please try again.',
      );
    }
  };

  const handleFile = async (file: File) => {
    const validationError = await validateFile(file, withWebp);
    if (validationError) {
      setError(validationError);
      return;
    }
    void runUpload(file);
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isProcessing) onClose();
      }}
      width={522}
      isDismissable={!isProcessing}
    >
      <Dialog.Content aria-label={title}>
        <div data-panel className='contents'>
          <div className='flex items-center justify-between px-6 pt-6 pb-4'>
            <h2 className='t20-semibold text-(--content-neutral-strong)'>{title}</h2>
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
              <div
                className='flex h-48 flex-col items-center justify-center gap-4 rounded-lg border-[1.5px] border-dashed border-(--border-neutral-light) px-1' // design-allow-arbitrary
              >
                <div
                  className='h-9 w-9 animate-spin rounded-full border-3 border-(--border-neutral-medium) border-t-(--content-neutral-medium)'
                  aria-hidden='true'
                />
                <span className='t12-regular text-center text-(--content-neutral-medium)'>
                  Loading
                </span>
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
                  const files = event.dataTransfer.files;
                  if (files.length > 1) {
                    toast.danger(MULTIPLE_FILES_MESSAGE);
                    return;
                  }
                  const file = files[0];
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
                    Supported files: SVG, PNG, JPG{withWebp ? ', WebP' : ''}. Max 10MB each.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept={acceptFor('pattern', withWebp ? WITH_WEBP_UPLOAD : PATTERN_UPLOAD)}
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

              {showExamples ? (
                <div className='flex flex-col gap-4'>
                  <span className='t12-regular text-(--content-neutral-strong)'>
                    Image you should use
                  </span>
                  <div className='flex gap-2'>
                    {EXAMPLES.map((example) => (
                      <div
                        key={example.name}
                        className='relative h-24 flex-1 overflow-hidden rounded-lg border border-(--border-neutral-light)'
                      >
                        <Image
                          src={example.image}
                          alt=''
                          fill
                          sizes='160px'
                          className='object-cover'
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
