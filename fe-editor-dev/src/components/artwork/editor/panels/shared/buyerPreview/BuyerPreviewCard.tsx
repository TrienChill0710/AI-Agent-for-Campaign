'use client';

import type React from 'react';
import { Info } from 'lucide-react';
import { InfoBubble } from '@/components/artwork/editor/panels/image/InfoBubble';
import {
  BUYER_PREVIEW_HEADER_HEIGHT,
  BUYER_PREVIEW_INFO_TEXT,
  BUYER_PREVIEW_SCROLL_MAX_HEIGHT,
} from '@/constants/artworkPersonalize.constants';

/**
 * The floating buyer preview card: the "Buyer preview" title sits inside the card, above
 * a divider, with the preview content below. The header height is fixed by
 * BUYER_PREVIEW_HEADER_HEIGHT so the camera-fit math stays in sync with the layout.
 */
export default function BuyerPreviewCard({
  action,
  children,
}: {
  action?: React.ReactNode;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <aside
      aria-label='Buyer preview'
      data-panel
      data-canvas-wheel
      className='flex flex-col rounded-2xl bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)'
    >
      <div
        className='flex items-center justify-between border-b border-(--border-neutral-light) px-4'
        style={{ height: BUYER_PREVIEW_HEADER_HEIGHT }}
      >
        <div className='flex h-4 items-center gap-1 text-(--content-neutral-medium) transition-colors group-hover/preview:text-(--content-info-default)'>
          {/* The aside's aria-label already names the region. */}
          <span className='t12-medium' aria-hidden='true'>
            Buyer preview
          </span>
          <InfoBubble text={BUYER_PREVIEW_INFO_TEXT} width={320} placement='top'>
            <Info size={12} className='cursor-pointer' />
          </InfoBubble>
        </div>
        {action}
      </div>
      <div className='flex items-start gap-4 p-4'>{children}</div>
    </aside>
  );
}

export function BuyerPreviewScrollArea({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      data-buyer-preview-scroll
      className='-mx-4 flex w-73 shrink-0 flex-col gap-6 overflow-y-auto px-4'
      style={{ maxHeight: BUYER_PREVIEW_SCROLL_MAX_HEIGHT }}
    >
      {children}
    </div>
  );
}
