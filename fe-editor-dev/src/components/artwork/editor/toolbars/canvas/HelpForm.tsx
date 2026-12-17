'use client';

import { useState } from 'react';
import type React from 'react';

interface HelpFormProps {
  title: string;
  placeholder: string;
  onBack: () => void;
  onClose: () => void;
  onSubmit: (text: string) => Promise<void>;
}

export default function HelpForm({
  title,
  placeholder,
  onBack,
  onClose,
  onSubmit,
}: HelpFormProps): React.ReactElement {
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmit(text.trim());
      onClose();
    } catch {
      // Error toast is shown by onSubmit; form stays open for retry
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasText = text.trim().length > 0;

  return (
    <div
      className='flex w-130.5 flex-col justify-end gap-4 p-4'
      style={{ maxWidth: 'calc(100vw - 32px)' }}
    >
      <h2 className='text-xl font-semibold tracking-[-0.05em] text-(--content-neutral-strong) design-allow-arbitrary:tracking'>
        {title}
      </h2>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        // biome-ignore lint/a11y/noAutofocus: auto-focus required for immediate typing in help form
        autoFocus
        disabled={isSubmitting}
        className='min-h-16 w-full resize-none rounded-xl border border-(--border-primary-default) bg-(--background-common-surface) px-3 py-2.5 text-xs font-normal text-(--content-neutral-strong) placeholder:text-(--content-neutral-medium) outline-none disabled:opacity-50'
      />
      <div className='flex justify-end gap-3'>
        <button
          type='button'
          onClick={onBack}
          disabled={isSubmitting}
          className='flex items-center justify-center gap-2 rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface) px-3 py-2 text-xs font-bold text-(--content-neutral-strong) cursor-pointer transition-colors hover:bg-(--background-neutral-light) disabled:cursor-not-allowed disabled:opacity-50'
        >
          Cancel
        </button>
        <button
          type='button'
          onClick={handleSubmit}
          disabled={!hasText || isSubmitting}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
            hasText && !isSubmitting
              ? 'bg-(--background-primary-default) text-white cursor-pointer hover:opacity-90'
              : 'bg-(--background-neutral-light-hover) text-(--content-neutral-light) cursor-not-allowed'
          }`}
        >
          Send
        </button>
      </div>
    </div>
  );
}
