'use client';

import { FileCheck, X } from 'lucide-react';
import { useId, useRef } from 'react';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';
import Text from '@/components/system/Text/Text';

interface PluginFileFieldProps {
  label: string;
  /** What the file must be (type, size); shown under the label. */
  hint: string;
  accept: string;
  file: File | null;
  error?: string;
  isDisabled?: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
}

/**
 * One file of a plugin upload: a picker button, the chosen file's name, and the error for
 * it. The native input is hidden and labelled `<label> file` so it stays reachable.
 */
export default function PluginFileField({
  label,
  hint,
  accept,
  file,
  error,
  isDisabled,
  onPick,
  onClear,
}: PluginFileFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-start justify-between gap-4'>
        <div className='flex flex-col gap-0.5'>
          <Text size='14' weight='medium'>
            {label}
          </Text>
          <Text size='12' color='muted'>
            {hint}
          </Text>
        </div>
        <input
          ref={inputRef}
          type='file'
          accept={accept}
          aria-label={`${label} file`}
          aria-describedby={error ? errorId : undefined}
          tabIndex={-1}
          className='sr-only'
          onChange={(event) => {
            const picked = event.target.files?.[0];
            // Reset so picking the same file again still fires a change.
            event.target.value = '';
            if (picked) onPick(picked);
          }}
        />
        <Button
          variant='outline'
          color='neutral'
          size='small'
          isDisabled={isDisabled}
          onPress={() => inputRef.current?.click()}
        >
          {file ? 'Replace' : 'Choose file'}
        </Button>
      </div>
      {file && (
        <div className='flex items-center gap-2 rounded-(--radius-8) bg-(--background-neutral-light) px-3 py-2'>
          <FileCheck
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
            isDisabled={isDisabled}
            onPress={onClear}
          />
        </div>
      )}
      {error && (
        <Text id={errorId} size='12' color='danger' className='whitespace-pre-line'>
          {error}
        </Text>
      )}
    </div>
  );
}
