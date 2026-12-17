'use client';

import type React from 'react';
import { useId } from 'react';
import { X } from 'lucide-react';

/**
 * Tag-style word input: existing words as removable chips plus a draft field, with the
 * error / hint line under it. Presentation only; the caller owns state, validation and
 * the key / paste / composition handlers.
 */
export default function WordTagInput({
  words,
  draft,
  error,
  hint,
  placeholder,
  ariaLabel,
  id,
  inputRef,
  maxRows,
  onDraftChange,
  onCommit,
  onRemove,
  onKeyDown,
  onPaste,
  onComposition,
}: {
  words: string[];
  draft: string;
  error: string | null;
  hint: React.ReactNode;
  placeholder: string;
  ariaLabel: string;
  /** Input id, for a visible `<label htmlFor>`. */
  id?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  /** Caps the box at this many chip rows; more words scroll inside it. Unlimited when omitted. */
  maxRows?: number;
  onDraftChange: (value: string) => void;
  onCommit: () => void;
  onRemove: (index: number) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onComposition: (event: React.CompositionEvent<HTMLInputElement>) => void;
}): React.ReactElement {
  const messageId = useId();
  const hasMessage = Boolean(error) || hint != null;
  // Chip row = 22px (16px text + 4px padding + 2px border), rows 8px apart (gap-2): the
  // inner list scrolls past `maxRows` whole rows, inside the box's padding so no row is cut.
  const maxHeight = maxRows ? `${maxRows * 22 + (maxRows - 1) * 8}px` : undefined;
  return (
    <div className='flex flex-col gap-2'>
      <div
        className={`rounded-xl border bg-(--background-common-inverse) p-3 transition-[border-color,box-shadow] duration-200 ${
          error
            ? 'border-(--content-danger-default) focus-within:shadow-(--shadow-focus-danger-ring)'
            : 'border-(--border-neutral-light) [&:hover:not(:focus-within)]:border-(--border-primary-light-hover) focus-within:border-(--border-primary-light-selected) focus-within:shadow-(--shadow-focus-primary-ring)'
        }`}
      >
        <div
          style={maxHeight ? { maxHeight } : undefined}
          className='flex flex-wrap items-center gap-2 overflow-y-auto'
        >
          {words.map((word, index) => (
            <span
              key={`${word}-${index}`}
              className='inline-flex items-center gap-1 rounded-md border border-(--border-neutral-light) bg-(--background-common-surface) px-2 py-0.5 text-xs text-(--content-neutral-strong)'
            >
              {word}
              <button
                type='button'
                aria-label={`Remove ${word}`}
                onClick={() => onRemove(index)}
                className='flex h-3.5 w-3.5 cursor-pointer items-center justify-center rounded text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
              >
                <X size={11} />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            id={id}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onCompositionStart={onComposition}
            onCompositionEnd={onComposition}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={onCommit}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-invalid={error ? true : undefined}
            aria-describedby={hasMessage ? messageId : undefined}
            className='min-w-16 flex-1 overflow-hidden border-none bg-transparent p-0 t12-regular text-ellipsis whitespace-nowrap text-(--content-neutral-strong) outline-none placeholder:text-(--content-neutral-medium)'
          />
        </div>
      </div>
      {error ? (
        <p
          id={messageId}
          role='alert'
          className='t10-regular text-(--content-danger-default) mt-0.5'
        >
          {error}
        </p>
      ) : hint != null ? (
        <p id={messageId} className='t10-regular text-(--content-neutral-medium) mt-0.5'>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
