'use client';

import { useState } from 'react';
import { Dialog, Button as RACButton } from 'react-aria-components';
import TextField from '@/components/system/TextField/TextField';

interface TemplateNameDialogProps {
  title: string;
  initialName?: string;
  onSave: (name: string) => void;
}

export default function TemplateNameDialog({
  title,
  initialName = '',
  onSave,
}: TemplateNameDialogProps) {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();
  const canSave = trimmed !== '' && trimmed !== initialName;

  const submit = () => {
    if (!canSave) return;
    onSave(trimmed);
  };

  return (
    <Dialog aria-label={title} className='flex flex-col gap-2 p-3 outline-none'>
      <div className='flex items-center gap-2'>
        <span className='min-w-0 flex-1 truncate text-(--content-neutral-medium) t12-medium'>
          {title}
        </span>
        <RACButton
          className='cursor-pointer text-(--content-primary-default) t12-medium data-disabled:cursor-not-allowed data-disabled:opacity-50'
          isDisabled={!canSave}
          onPress={submit}
        >
          Save
        </RACButton>
      </div>
      <TextField
        size='xs'
        aria-label='Template name'
        placeholder='Template name'
        value={name}
        onChange={setName}
        autoFocus
        onKeyDown={(event) => {
          if (event.key === 'Enter') submit();
        }}
      />
    </Dialog>
  );
}
