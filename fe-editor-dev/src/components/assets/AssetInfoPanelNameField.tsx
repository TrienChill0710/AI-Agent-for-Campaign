'use client';

import { useId } from 'react';
import { LIBRARY_NAME_MAX_LENGTH } from '@/constants/assets.constant';

interface AssetInfoPanelNameFieldProps {
  name: string;
  onChange: (next: string) => void;
  /** Fires on Enter only; clicking away keeps the draft (spec I-32, R-A55). */
  onCommit?: () => void;
  /** Fires on Escape, so the caller can put the saved name back. */
  onCancel?: () => void;
  errorLabel: string;
}

export default function AssetInfoPanelNameField({
  name,
  onChange,
  onCommit,
  onCancel,
  errorLabel,
}: AssetInfoPanelNameFieldProps) {
  const hasError = name.trim() === '';
  const errorId = useId();

  return (
    <>
      <input
        type='text'
        value={name}
        maxLength={LIBRARY_NAME_MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (hasError) return;
            onCommit?.();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancel?.();
          }
        }}
        aria-label='Name'
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className={`h-11 w-full bg-transparent border rounded-xl px-3 t14-regular text-(--content-neutral-strong) focus:outline-none focus:ring-2 ${
          hasError
            ? 'border-(--content-danger-default) focus:ring-(--content-danger-default)'
            : 'border-(--border-neutral-light) focus:ring-(--border-primary-default)'
        }`}
      />
      {hasError && (
        <span id={errorId} className='t12-regular text-(--content-danger-default)'>
          {errorLabel}
        </span>
      )}
    </>
  );
}
