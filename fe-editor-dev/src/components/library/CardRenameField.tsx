'use client';

import { Check, LoaderCircle } from 'lucide-react';
import { type FocusEvent, useEffect, useRef, useState } from 'react';
import { LIBRARY_NAME_MAX_LENGTH } from '@/constants/assets.constant';

export interface CardRenameFieldStyle {
  inputFont?: string;
  placeholder?: string;
  saveButtonClassName?: string;
  saveIconSize?: number;
}

interface CardRenameFieldProps extends CardRenameFieldStyle {
  initialName: string;
  onSave: (name: string) => void;
  onCancel: () => void;
  allowUnchanged?: boolean;
  maxLength?: number;
  /** Disables the field and swaps the save button for a spinner while a rename is in flight. */
  isSaving?: boolean;
  /**
   * Shown under the field when it is committed empty (Enter or the save
   * button). An empty name can never be saved either way; this only adds the
   * message, e.g. the artwork listing's "Name cannot be empty".
   */
  emptyMessage?: string;
}

/**
 * Spec R-A21 / I-09b: an empty name cannot be saved, Escape is the only way
 * out without saving, and a click elsewhere hands focus straight back.
 */
export default function CardRenameField({
  initialName,
  onSave,
  onCancel,
  allowUnchanged = false,
  maxLength = LIBRARY_NAME_MAX_LENGTH,
  isSaving = false,
  emptyMessage,
  inputFont = 't14-medium',
  placeholder = 'Enter name...',
  saveButtonClassName = 'size-10',
  saveIconSize = 28,
}: CardRenameFieldProps) {
  const [value, setValue] = useState(initialName);
  const [showEmptyError, setShowEmptyError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const trimmed = value.trim();
  const canSave = trimmed !== '';

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, []);

  // A save disables the field and drops focus; a failed one hands it back (US-13B EC-05).
  useEffect(() => {
    if (!isSaving) inputRef.current?.focus();
  }, [isSaving]);

  const commit = () => {
    if (isSaving) return;
    if (!canSave) {
      if (emptyMessage) setShowEmptyError(true);
      return;
    }
    if (allowUnchanged || trimmed !== initialName) {
      onSave(trimmed);
      return;
    }
    onCancel();
  };

  const keepFocus = (event: FocusEvent<HTMLInputElement>) => {
    if (event.relatedTarget === saveRef.current) return;
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className='flex w-full flex-col gap-1.5'>
      <div className='flex h-10 w-full items-center overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface)'>
        <input
          ref={inputRef}
          type='text'
          value={value}
          maxLength={maxLength}
          disabled={isSaving}
          onChange={(e) => {
            setValue(e.target.value);
            if (showEmptyError && e.target.value.trim()) setShowEmptyError(false);
          }}
          onClick={(e) => e.stopPropagation()}
          onBlur={keepFocus}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              onCancel();
            }
          }}
          className={`h-full min-w-0 flex-1 bg-transparent px-3 ${inputFont} text-(--content-neutral-strong) outline-none`}
          placeholder={placeholder}
          aria-label='Name'
        />
        {/* A filled segment of the field, not the neutral round IconButton, so it stays native. */}
        <button
          ref={saveRef}
          type='button'
          aria-label='Save name'
          disabled={!canSave || isSaving}
          onClick={(e) => {
            e.stopPropagation();
            commit();
          }}
          className={`flex ${saveButtonClassName} shrink-0 cursor-pointer items-center justify-center bg-(--background-primary-default) transition-colors outline-none hover:bg-(--background-primary-hover) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--content-others-inverse) ${
            isSaving
              ? 'disabled:cursor-default'
              : 'disabled:cursor-not-allowed disabled:bg-(--background-common-disable)'
          }`}
        >
          {isSaving ? (
            <LoaderCircle className='animate-spin text-(--content-others-inverse)' size={20} />
          ) : (
            <Check size={saveIconSize} className='text-(--content-others-inverse)' />
          )}
        </button>
      </div>
      {showEmptyError && emptyMessage && (
        <p className='m-0 t12-regular text-(--content-danger-default)'>{emptyMessage}</p>
      )}
    </div>
  );
}
