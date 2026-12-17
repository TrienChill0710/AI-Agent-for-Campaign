'use client';

import type React from 'react';
import { useId } from 'react';
import type { WordTagDraft } from './useWordTagDraft';
import WordTagInput from './WordTagInput';

/** Visible label (also the field's name), or only an accessible name: one is required. */
type WordTagFieldName =
  | { label: string; ariaLabel?: string }
  | { label?: undefined; ariaLabel: string };

/** A tag field bound to a `useWordTagDraft`, with an optional visible label above it. */
export default function WordTagField({
  draft,
  label,
  ariaLabel = label,
  hint,
  placeholder = ariaLabel,
  error = draft.error,
  maxRows,
}: WordTagFieldName & {
  draft: WordTagDraft;
  /** Caps the box at this many chip rows; more words scroll inside it. */
  maxRows?: number;
  hint: React.ReactNode;
  /** Shown while the field has no tag; defaults to the field's name. */
  placeholder?: string;
  /** Message under the field; defaults to the draft's own. */
  error?: string | null;
}): React.ReactElement {
  const id = useId();
  const input = (
    <WordTagInput
      id={id}
      words={draft.words}
      draft={draft.draft}
      error={error}
      hint={hint}
      placeholder={draft.words.length ? '' : (placeholder ?? '')}
      ariaLabel={ariaLabel ?? ''}
      maxRows={maxRows}
      onDraftChange={draft.onDraftChange}
      onCommit={draft.onCommit}
      onRemove={draft.onRemove}
      onKeyDown={draft.onKeyDown}
      onPaste={draft.onPaste}
      onComposition={draft.onComposition}
    />
  );
  if (!label) return input;
  return (
    <div className='flex flex-col gap-1.5'>
      <label htmlFor={id} className='t12-medium text-(--content-neutral-medium)'>
        {label}
      </label>
      {input}
    </div>
  );
}
