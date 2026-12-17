'use client';

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { CAMPAIGN_TITLE_MAX_LENGTH } from '@/constants/campaign.constants';

interface CampaignRenameFieldProps {
  name: string;
  isSaving: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
}

export default function CampaignRenameField({
  name,
  isSaving,
  onSave,
  onCancel,
}: CampaignRenameFieldProps) {
  const [value, setValue] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const isSettledRef = useRef(false);

  useEffect(() => {
    inputRef.current?.select();
  }, []);

  const settle = (callback: () => void) => {
    if (isSettledRef.current || isSaving) return;
    isSettledRef.current = true;
    callback();
  };

  const commit = () =>
    settle(() => {
      const next = value.trim();
      if (!next || next === name) onCancel();
      else onSave(next);
    });

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      settle(onCancel);
    }
  };

  return (
    <span
      className='flex h-10 items-center rounded-md bg-(--background-neutral-light) p-1'
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <input
        ref={inputRef}
        aria-label='Campaign name'
        className='h-8 w-full min-w-0 bg-transparent t12-medium text-(--content-neutral-strong) outline-none disabled:opacity-60'
        value={value}
        maxLength={CAMPAIGN_TITLE_MAX_LENGTH}
        disabled={isSaving}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={commit}
      />
    </span>
  );
}
