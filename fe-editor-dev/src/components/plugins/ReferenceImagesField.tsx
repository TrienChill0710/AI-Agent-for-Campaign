'use client';

import { ImageIcon, X } from 'lucide-react';
import { useRef, useState } from 'react';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';
import Text from '@/components/system/Text/Text';
import type { UploadConstraint } from '@/utils/uploadValidation.util';
import {
  acceptFor,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';

export const MAX_REFERENCE_IMAGES = 5;

const REFERENCE_IMAGE: UploadConstraint = {
  extensions: ['png', 'jpg', 'jpeg', 'webp'],
  maxSize: 5 * 1024 * 1024,
};

interface ReferenceImagesFieldProps {
  files: File[];
  isDisabled?: boolean;
  onChange: (files: File[]) => void;
}

/** Up to five example images for a plugin request; refused picks are listed under it. */
export default function ReferenceImagesField({
  files,
  isDisabled,
  onChange,
}: ReferenceImagesFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // While picks are checked the list is locked: `files` is read once the checks finish, so a
  // removal in the meantime would be undone.
  const [isAdding, setIsAdding] = useState(false);
  const isLocked = isDisabled || isAdding;

  /** The message for a file that may not be attached, or null. */
  const rejectionOf = async (file: File) => {
    try {
      const rejection = await validateUploadFile('image', file, REFERENCE_IMAGE);
      return rejection ? uploadRejectionMessage('image', rejection, REFERENCE_IMAGE) : null;
    } catch {
      return 'File could not be read. Please choose it again.';
    }
  };

  const add = async (picked: File[]) => {
    setIsAdding(true);
    const messages: string[] = [];
    const accepted: File[] = [];
    for (const file of picked) {
      const rejection = await rejectionOf(file);
      if (rejection) messages.push(`${file.name}: ${rejection}`);
      else accepted.push(file);
    }
    const room = MAX_REFERENCE_IMAGES - files.length;
    if (accepted.length > room) {
      messages.push(`You can attach up to ${MAX_REFERENCE_IMAGES} images`);
    }
    setErrors(messages);
    onChange([...files, ...accepted.slice(0, Math.max(room, 0))]);
    setIsAdding(false);
  };

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-start justify-between gap-4'>
        <div className='flex flex-col gap-0.5'>
          <Text size='14' weight='medium'>
            Reference images
          </Text>
          <Text size='12' color='muted'>
            Optional. Up to {MAX_REFERENCE_IMAGES} PNG, JPG or WebP images, 5 MB each.
          </Text>
        </div>
        <input
          ref={inputRef}
          type='file'
          multiple
          accept={acceptFor('image', REFERENCE_IMAGE)}
          aria-label='Reference images'
          tabIndex={-1}
          className='sr-only'
          onChange={(event) => {
            const picked = Array.from(event.target.files ?? []);
            event.target.value = '';
            if (picked.length > 0) void add(picked);
          }}
        />
        <Button
          variant='outline'
          color='neutral'
          size='small'
          isDisabled={isLocked || files.length >= MAX_REFERENCE_IMAGES}
          onPress={() => inputRef.current?.click()}
        >
          Add images
        </Button>
      </div>
      {files.length > 0 && (
        <ul className='flex flex-col gap-1'>
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className='flex items-center gap-2 rounded-(--radius-8) bg-(--background-neutral-light) px-3 py-2'
            >
              <ImageIcon
                size={16}
                aria-hidden='true'
                className='shrink-0 text-(--content-neutral-medium)'
              />
              <Text as='span' size='14' className='min-w-0 flex-1 truncate'>
                {file.name}
              </Text>
              <IconButton
                size='24'
                icon={<X size={14} />}
                aria-label={`Remove ${file.name}`}
                isDisabled={isLocked}
                onPress={() => onChange(files.filter((_, at) => at !== index))}
              />
            </li>
          ))}
        </ul>
      )}
      {errors.map((message) => (
        <Text key={message} size='12' color='danger'>
          {message}
        </Text>
      ))}
    </div>
  );
}
