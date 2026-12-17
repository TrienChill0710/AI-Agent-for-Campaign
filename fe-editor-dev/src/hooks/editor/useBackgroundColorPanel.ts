'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';

export function useBackgroundColorPanel(isBackgroundPanelActive: boolean) {
  const openSignal = useMockupEditorStore((s) => s.openBackgroundColorPicker);
  const [isOpen, setIsOpen] = useState(false);
  const lastSignalRef = useRef(openSignal);

  useEffect(() => {
    if (openSignal === lastSignalRef.current) return;
    lastSignalRef.current = openSignal;
    if (isBackgroundPanelActive) setIsOpen(true);
  }, [openSignal, isBackgroundPanelActive]);

  useEffect(() => {
    if (!isBackgroundPanelActive) setIsOpen(false);
  }, [isBackgroundPanelActive]);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  return { isOpen: isOpen && isBackgroundPanelActive, open, close };
}
