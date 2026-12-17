'use client';

import type React from 'react';
import { PAGE_NAME_MAX_LENGTH } from '@makeit-pod/core/artwork/pages/artworkPageNaming';
import { useArtworkPageRename } from '@/hooks/artwork/editor/useArtworkPageRename';

interface ArtworkPageRenameInputProps {
  name: string;
  onCommit: (name: string) => void;
}

/**
 * Row becomes this inline input while renaming (no drag handle, per Figma).
 * A native `<input>` is an editable target for the global keyboard-shortcuts
 * listener (`isEditableTarget`), so canvas shortcuts (Delete, Ctrl+A, V/H
 * tools, ...) never fire while the user types a page name.
 */
export default function ArtworkPageRenameInput({
  name,
  onCommit,
}: ArtworkPageRenameInputProps): React.ReactElement {
  const { value, setValue, inputRef, onKeyDown, onBlur } = useArtworkPageRename(name, onCommit);

  return (
    <input
      ref={inputRef}
      value={value}
      maxLength={PAGE_NAME_MAX_LENGTH}
      aria-label='Page name'
      className='h-6 w-full min-w-0 flex-1 rounded-lg bg-(--background-neutral-light) px-2 text-(--content-neutral-strong) outline-none t14-medium'
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    />
  );
}
