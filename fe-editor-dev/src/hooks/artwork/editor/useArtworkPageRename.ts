'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizePageName } from '@makeit-pod/core/artwork/pages/artworkPageNaming';

interface UseArtworkPageRenameResult {
  value: string;
  setValue: (next: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onBlur: () => void;
}

/**
 * Inline page-rename editing: autofocus + select-all on mount, Enter/blur
 * commits (trimmed, capped, empty reverts to `initialName`), Esc cancels.
 * `onCommit` is only called with a normalized non-empty name.
 */
export function useArtworkPageRename(
  initialName: string,
  onCommit: (name: string) => void,
): UseArtworkPageRenameResult {
  const [value, setValue] = useState(initialName);
  const inputRef = useRef<HTMLInputElement>(null);
  // Guards against onBlur firing again after Enter already committed.
  const committedRef = useRef(false);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, []);

  const commit = useCallback(() => {
    if (committedRef.current) return;
    committedRef.current = true;
    const normalized = normalizePageName(value);
    onCommit(normalized ?? initialName);
  }, [initialName, onCommit, value]);

  const cancel = useCallback(() => {
    committedRef.current = true;
    onCommit(initialName);
  }, [initialName, onCommit]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commit();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        // Esc only leaves rename mode — without this the keydown bubbles to the
        // Pages popover (react-aria overlay), which closes the whole dropdown.
        event.stopPropagation();
        cancel();
      }
    },
    [cancel, commit],
  );

  return { value, setValue, inputRef, onKeyDown, onBlur: commit };
}
