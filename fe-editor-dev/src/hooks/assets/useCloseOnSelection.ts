'use client';

import { useEffect, useRef } from 'react';

export function useCloseOnSelection(isSelectionMode: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (isSelectionMode) closeRef.current();
  }, [isSelectionMode]);
}
