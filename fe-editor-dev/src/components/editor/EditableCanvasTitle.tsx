'use client';

import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import BrandSymbol from '@/assets/images/brand-symbol.svg';

interface EditableCanvasTitleProps {
  name: string;
  logoAriaLabel: string;
  onLogoClick: () => void;
  onNameChange?: (name: string) => void;
  isEditable?: boolean;
  placeholder?: string;
}

const CONTAINER_CLASS =
  'inline-flex min-w-0 items-center gap-2 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) px-2 py-1 max-w-[250px]'; // design-allow-arbitrary: max width 250px per Figma

const LOGO_BUTTON_CLASS =
  'flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-(--background-neutral-light) focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2';

const TITLE_BUTTON_BASE_CLASS =
  'flex min-w-0 items-center gap-1.5 rounded-lg p-1 transition-colors focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2';

export default function EditableCanvasTitle({
  name,
  logoAriaLabel,
  onLogoClick,
  onNameChange,
  isEditable = true,
  placeholder = 'Untitled',
}: EditableCanvasTitleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);
  const [editWidth, setEditWidth] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleButtonRef = useRef<HTMLButtonElement | null>(null);

  const displayName = name.trim() || placeholder;

  const startEditing = useCallback(() => {
    if (!isEditable) return;
    setEditWidth(titleButtonRef.current?.offsetWidth ?? null);
    setEditValue(displayName);
    setIsEditing(true);
  }, [displayName, isEditable]);

  const cancel = useCallback(() => {
    setEditValue(displayName);
    setIsEditing(false);
    setEditWidth(null);
  }, [displayName]);

  const save = useCallback(() => {
    const nextName = editValue.trim();
    if (!nextName) {
      // Rỗng → quay về tên cũ thay vì báo lỗi
      cancel();
      return;
    }

    onNameChange?.(nextName);
    setIsEditing(false);
    setEditWidth(null);
  }, [cancel, editValue, onNameChange]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      save();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    }
  };

  const handleBlur = () => {
    save();
  };

  useEffect(() => {
    if (isEditing) inputRef.current?.select();
  }, [isEditing]);

  useEffect(() => {
    if (isEditing) return;

    setEditValue(displayName);
  }, [displayName, isEditing]);

  return (
    <div className='min-w-0 flex-1'>
      <div className={`pointer-events-auto ${CONTAINER_CLASS}`}>
        <button
          type='button'
          onClick={onLogoClick}
          className={LOGO_BUTTON_CLASS}
          aria-label={logoAriaLabel}
        >
          <BrandSymbol
            aria-hidden
            viewBox='2 6 36 36'
            className='size-7 text-(--content-neutral-strong)'
          />
        </button>
        <div className='h-4 w-px bg-(--border-neutral-light)' />

        {isEditing ? (
          <div
            className='flex flex-col rounded-md bg-(--background-neutral-light) p-1'
            style={{ minWidth: editWidth ?? undefined }}
          >
            <input
              ref={inputRef}
              value={editValue}
              onChange={(event) => setEditValue(event.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              maxLength={100}
              aria-label='Canvas name'
              className='field-sizing-content min-w-0 bg-transparent text-xs font-medium text-(--content-neutral-light) outline-none'
            />
          </div>
        ) : (
          <button
            type='button'
            onClick={startEditing}
            disabled={!isEditable}
            title={displayName}
            ref={titleButtonRef}
            className={`${TITLE_BUTTON_BASE_CLASS} ${
              isEditable ? 'cursor-pointer hover:bg-(--background-neutral-light)' : 'cursor-default'
            }`}
          >
            <span className='truncate text-xs font-medium text-(--content-neutral-strong)'>
              {displayName}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
