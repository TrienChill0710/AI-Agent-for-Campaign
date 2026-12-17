'use client';

import type React from 'react';
import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import SharedLayerCreatedTooltip from '@/components/artwork/editor/onboarding/SharedLayerCreatedTooltip';

const TOOLTIP_GAP = 8;
const TOOLTIP_ARROW_CENTER = 88;
const FIND_ROW_MAX_FRAMES = 30;

type Position = { left: number; top: number };

type SharedLayerPanelTooltipProps = {
  layerId: string;
  onDismiss: () => void;
};

type RowAnchor = { row: HTMLElement; panel: HTMLElement };

function findRowAnchor(layerId: string): RowAnchor | null {
  const row = document.querySelector<HTMLElement>(
    `[data-panel] [data-layer-row][data-id="${CSS.escape(layerId)}"]`,
  );
  const panel = row?.closest<HTMLElement>('[data-panel]');
  return row && panel ? { row, panel } : null;
}

function measureRowAnchor({ row, panel }: RowAnchor): Position | null {
  const rowRect = row.getBoundingClientRect();
  const panelRect = panel.getBoundingClientRect();
  const centerY = rowRect.top + rowRect.height / 2;
  if (centerY < panelRect.top || centerY > panelRect.bottom) return null;
  return { left: panelRect.right + TOOLTIP_GAP, top: centerY - TOOLTIP_ARROW_CENTER };
}

export default function SharedLayerPanelTooltip({
  layerId,
  onDismiss,
}: SharedLayerPanelTooltipProps): React.ReactElement | null {
  const [position, setPosition] = useState<Position | null>(null);

  useLayoutEffect(() => {
    let frame = 0;
    let attempts = 0;
    let anchorPanel: HTMLElement | null = null;
    const apply = (next: Position | null) =>
      setPosition((prev) => (prev?.left === next?.left && prev?.top === next?.top ? prev : next));
    const measure = () => {
      const anchor = findRowAnchor(layerId);
      anchorPanel = anchor?.panel ?? null;
      apply(anchor ? measureRowAnchor(anchor) : null);
      if (anchor === null && attempts < FIND_ROW_MAX_FRAMES) {
        attempts += 1;
        frame = requestAnimationFrame(measure);
      }
    };
    const remeasure = () => {
      cancelAnimationFrame(frame);
      attempts = 0;
      measure();
    };
    measure();
    window.addEventListener('resize', remeasure);
    window.addEventListener('scroll', remeasure, true);
    const observer = new MutationObserver((mutations) => {
      const panel = anchorPanel;
      if (panel?.isConnected && !mutations.some((mutation) => panel.contains(mutation.target))) {
        return;
      }
      remeasure();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('scroll', remeasure, true);
      observer.disconnect();
    };
  }, [layerId]);

  if (!position) return null;

  return createPortal(
    <div className='fixed z-40' style={position}>
      <SharedLayerCreatedTooltip onDismiss={onDismiss} />
    </div>,
    document.body,
  );
}
