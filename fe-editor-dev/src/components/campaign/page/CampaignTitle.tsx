'use client';

import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Button as RACButton } from 'react-aria-components';
import { CAMPAIGN_TITLE_MAX_LENGTH } from '@/constants/campaign.constants';

const EMPTY_ERROR = 'Campaign name cannot be empty';

interface CampaignTitleProps {
  value: string;
  onChange: (value: string) => void;
  isReadOnly?: boolean;
}

export default function CampaignTitle({ value, onChange, isReadOnly = false }: CampaignTitleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [hasError, setHasError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isEditing]);

  const startEditing = () => {
    setDraft(value);
    setHasError(false);
    setIsEditing(true);
  };

  const save = () => {
    if (draft.trim() === '') {
      setHasError(true);
      inputRef.current?.focus();
      return;
    }
    onChange(draft);
    setHasError(false);
    setIsEditing(false);
  };

  const cancel = () => {
    setDraft(value);
    setHasError(false);
    setIsEditing(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      save();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '') setHasError(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  if (isReadOnly) {
    return (
      <span
        className='min-w-0 max-w-120 truncate px-1 text-(--content-foreground) tracking-tighter t20-semibold'
        title={value}
      >
        {value}
      </span>
    );
  }

  if (!isEditing) {
    return (
      <button
        type='button'
        className='min-w-0 max-w-120 cursor-text truncate rounded-md border-none bg-transparent px-1 text-left text-(--content-foreground) tracking-tighter t20-semibold hover:bg-black/4'
        title={value}
        aria-label='Rename campaign'
        onClick={startEditing}
      >
        {value}
      </button>
    );
  }

  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <div className='flex items-center gap-2'>
        <input
          ref={inputRef}
          value={draft}
          maxLength={CAMPAIGN_TITLE_MAX_LENGTH}
          aria-label='Campaign name'
          aria-invalid={hasError}
          className={`w-120 max-w-full rounded-md border bg-transparent px-1 text-(--content-foreground) tracking-tighter t20-semibold outline-none ${
            hasError ? 'border-(--content-danger-default)' : 'border-(--border-primary-default)'
          }`}
          onChange={(event) => {
            setDraft(event.target.value);
            if (event.target.value.trim() !== '') setHasError(false);
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
        <RACButton
          className='flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-(--content-primary-default) hover:bg-black/4'
          aria-label='Save campaign name'
          onPress={save}
        >
          <Check size={18} aria-hidden='true' />
        </RACButton>
      </div>
      {hasError && (
        <span role='alert' className='t12-medium text-(--content-danger-default)'>
          {EMPTY_ERROR}
        </span>
      )}
    </div>
  );
}
