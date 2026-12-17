'use client';

import { type RefObject, useMemo } from 'react';
import Popover from '@/components/system/Popover/Popover';
import { useArtworkPageThumbnails } from '@/hooks/artwork/useArtworkPageTextures';
import type { CampaignArtworkPage } from '@/types/campaign.types';
import PageTileStrip, { type PageTileStripItem } from '../../shared/PageTileStrip';
import styles from './AdjustPosition.module.css';

const PICKER_OFFSET = 64;
const TOOLBAR_PICKER_OFFSET = 8;

interface SlotPagePickerProps {
  artworkId: string | number | null | undefined;
  pages: CampaignArtworkPage[];
  triggerRef: RefObject<Element | null>;
  disabledPageIds: ReadonlySet<number>;
  selectedPageId?: number | null;
  isAnchoredToToolbar?: boolean;
  onSelect: (pageId: number) => void;
  onClose: () => void;
}

export default function SlotPagePicker({
  artworkId,
  pages,
  triggerRef,
  disabledPageIds,
  selectedPageId = null,
  isAnchoredToToolbar = false,
  onSelect,
  onClose,
}: SlotPagePickerProps) {
  const pageIds = useMemo(() => pages.map((page) => page.id), [pages]);
  const { thumbnails } = useArtworkPageThumbnails(artworkId, pageIds);
  const items = useMemo<PageTileStripItem[]>(
    () =>
      pages.map((page) => ({
        id: page.id,
        name: disabledPageIds.has(page.id)
          ? `${page.name} (already used on this mockup)`
          : page.name,
        thumbnail: thumbnails[page.id],
      })),
    [disabledPageIds, pages, thumbnails],
  );

  return (
    <Popover
      isOpen
      triggerRef={triggerRef}
      placement='top'
      offset={isAnchoredToToolbar ? TOOLBAR_PICKER_OFFSET : PICKER_OFFSET}
      aria-label='Choose a page'
      className={styles.panel}
      onOpenChange={(isOpen) => !isOpen && onClose()}
    >
      <PageTileStrip
        variant='panel'
        autoFocus
        pages={items}
        selectedId={selectedPageId}
        disabledIds={disabledPageIds}
        onSelect={(page) => onSelect(Number(page.id))}
      />
    </Popover>
  );
}
