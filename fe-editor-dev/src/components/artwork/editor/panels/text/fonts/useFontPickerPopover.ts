'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export function useFontPickerPopover() {
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const setTriggerRef = useCallback((node: HTMLElement | null) => {
    triggerRef.current = node;
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setOffset(null);
      return;
    }
    const trigger = triggerRef.current;
    const panel = trigger?.closest('[data-panel]') as HTMLElement | null;
    if (!trigger || !panel) {
      setOffset(8);
      return;
    }
    const inset = trigger.getBoundingClientRect().left - panel.getBoundingClientRect().left;
    setOffset(inset + 8);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (contentRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      if (target.closest('[role="listbox"],[role="dialog"]')) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [open]);

  const toggle = useCallback(() => setOpen((prev) => !prev), []);
  const close = useCallback(() => setOpen(false), []);

  return { open, setOpen, toggle, close, offset, triggerRef, setTriggerRef, contentRef };
}
