'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { nonScaleStyle } from '@/components/artwork/editor/chrome/canvasUtils';
import { sanitizeLayoutTitle } from '@/utils/artworkEditor.util';

type ArtworkBoardTitleProps = {
  title: string;
  isActive: boolean;
  isEditing: boolean;
  maxWidth: number;
  zoom: number;
  cursor?: string;
  onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  onPointerMove?: React.PointerEventHandler<HTMLDivElement>;
  onPointerUp?: React.PointerEventHandler<HTMLDivElement>;
  onPointerCancel?: React.PointerEventHandler<HTMLDivElement>;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  onStartEdit: () => void;
  onCommit: (name: string) => void;
  onCancel: () => void;
};

export function getBoardTitleScreenGap(zoom: number): number {
  return zoom < 1 ? 22 : 28;
}

export default function ArtworkBoardTitle({
  title,
  isActive,
  isEditing,
  maxWidth,
  zoom,
  cursor,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
  onStartEdit,
  onCommit,
  onCancel,
}: ArtworkBoardTitleProps): React.ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(title);

  useEffect(() => {
    if (isEditing) {
      setDraft(title);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [isEditing, title]);

  const commit = () => {
    const trimmed = sanitizeLayoutTitle(draft).trim();
    if (!trimmed || trimmed === title) {
      onCancel();
      return;
    }
    onCommit(trimmed);
  };

  const baseClass = 'pointer-events-auto absolute text-xs leading-4 outline-none bg-transparent';
  const SCREEN_GAP = getBoardTitleScreenGap(zoom);
  const positionStyle: React.CSSProperties = {
    left: 64,
    top: 64 - SCREEN_GAP / zoom,
    marginLeft: -1 / zoom,
    ...nonScaleStyle(zoom),
  };

  if (isEditing) {
    return (
      <div
        data-board
        style={{ ...positionStyle, maxWidth }}
        className={`pointer-events-auto absolute inline-grid border-b border-dashed border-(--content-info-default) text-xs font-medium leading-4 ${draft ? 'bg-(--base-info-50)' : ''}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <span
          aria-hidden='true'
          className='invisible col-start-1 row-start-1 min-w-px overflow-hidden whitespace-pre'
        >
          {draft || title}
        </span>
        <input
          ref={inputRef}
          value={draft}
          placeholder={title}
          size={1}
          onChange={(event) => setDraft(sanitizeLayoutTitle(event.target.value))}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commit();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              onCancel();
            }
          }}
          className='col-start-1 row-start-1 w-full min-w-0 bg-transparent text-(--content-info-default) outline-none placeholder:text-(--background-info-subtle-press) selection:bg-(--base-info-100)! selection:text-(--base-info-500)!'
        />
      </div>
    );
  }

  return (
    <div
      data-board
      className={`${baseClass} select-none truncate ${
        isActive
          ? 'font-bold text-(--content-on-subtle-action-info)'
          : 'font-medium text-(--content-neutral-medium) hover:text-(--content-on-subtle-action-info)'
      }`}
      style={{ ...positionStyle, maxWidth, cursor }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onStartEdit();
      }}
    >
      {title}
    </div>
  );
}
