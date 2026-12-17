'use client';

import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Popover from '@/components/system/Popover/Popover';
import { ColorPickerModal } from './ColorPickerModal';

export function usePanelPopoverOffset(
  isOpen: boolean,
  triggerRef: React.RefObject<HTMLElement | null>,
  gap = 8,
): number | null {
  const [offset, setOffset] = useState<number | null>(null);

  useLayoutEffect(() => {
    const row = isOpen ? triggerRef.current : null;
    const panel = row?.closest('[data-panel]') as HTMLElement | null;
    if (!row || !panel) {
      setOffset(null);
      return;
    }
    const inset = row.getBoundingClientRect().left - panel.getBoundingClientRect().left;
    setOffset(inset + gap);
  }, [isOpen, triggerRef, gap]);

  return offset;
}

function getPanelTopCrossOffset(triggerRef: React.RefObject<HTMLElement | null>): number {
  const trigger = triggerRef.current;
  const panel = trigger?.closest('[data-panel]');
  if (!trigger || !panel) return 0;
  const popoverBorder = 2;
  return Math.round(
    panel.getBoundingClientRect().top - trigger.getBoundingClientRect().top + popoverBorder,
  );
}

interface PanelPopoverProps {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  children: React.ReactNode;
  offsetFromTrigger?: number;
  containerPadding?: number;
  alignToPanelTop?: boolean;
  /** Space between the popover and the panel its trigger sits in. */
  panelGap?: number;
}

export function PanelPopover({
  isOpen,
  triggerRef,
  onClose,
  children,
  offsetFromTrigger,
  containerPadding = 16,
  alignToPanelTop = false,
  panelGap,
}: PanelPopoverProps): React.ReactElement | null {
  const panelOffset = usePanelPopoverOffset(isOpen, triggerRef, panelGap);
  const offset = panelOffset == null ? null : (offsetFromTrigger ?? panelOffset);
  const crossOffset = alignToPanelTop ? getPanelTopCrossOffset(triggerRef) : 0;
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!isOpen || offset == null) return;
    const panel = contentRef.current?.firstElementChild as HTMLElement | null;
    if (!panel) return;
    let last = panel.offsetHeight;
    const observer = new ResizeObserver(() => {
      if (panel.offsetHeight === last) return;
      last = panel.offsetHeight;
      window.dispatchEvent(new Event('resize'));
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [isOpen, offset]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (contentRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      if (target.closest('[data-color-picker-modal],[data-placement],[role="listbox"]')) return;
      if (document.querySelector('[data-testid="underlay"], [data-placement] [role="listbox"]'))
        return;
      onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen || offset == null) return null;

  return (
    <Popover
      isOpen
      isNonModal
      shouldCloseOnInteractOutside={() => false}
      triggerRef={triggerRef}
      placement='left top'
      offset={offset}
      crossOffset={crossOffset}
      containerPadding={containerPadding}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <div ref={contentRef} data-panel className='contents'>
        {children}
      </div>
    </Popover>
  );
}

type ColorPickerModalProps = React.ComponentProps<typeof ColorPickerModal>;

interface ColorPickerPopoverProps
  extends Omit<
    ColorPickerModalProps,
    'embedded' | 'anchorRef' | 'positionMode' | 'showBackdrop' | 'closeOnBackdropClick'
  > {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
}

export function ColorPickerPopover({
  isOpen,
  triggerRef,
  onClose,
  ...modalProps
}: ColorPickerPopoverProps): React.ReactElement | null {
  return (
    <PanelPopover isOpen={isOpen} triggerRef={triggerRef} onClose={onClose}>
      <ColorPickerModal embedded onClose={onClose} {...modalProps} />
    </PanelPopover>
  );
}
