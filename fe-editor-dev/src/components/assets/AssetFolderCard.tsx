'use client';

import { closeActiveCardRename, useCardRename } from '@/hooks/assets/useCardRename';
import type { ReactNode } from 'react';
import { useState } from 'react';
import AssetCard, {
  AssetCardFooter,
  AssetCardMedia,
  type CardSelection,
} from '@/components/assets/AssetCard';
import CardActionsMenu from '@/components/library/CardActionsMenu';
import LibraryFolder, { LIBRARY_FOLDER_INSET } from '@/components/assets/LibraryFolder';

export interface AssetFolderItem {
  id: number;
  name: string;
  previews?: string[];
  tiles?: ReactNode[];
  fit?: 'contain' | 'cover';
  countLabel?: string;
}

interface AssetFolderCardProps {
  item: AssetFolderItem;
  href: string;
  selection?: CardSelection;
  onMenuOpenChange?: (isOpen: boolean) => void;
  onDuplicate?: () => void;
  onRename?: (name: string) => unknown;
  /** Dimmed and inert while a copy of it is being made. */
  isBusy?: boolean;
  /** Pulses briefly as a fresh copy; the first copy also scrolls into view. */
  isFlashing?: boolean;
  scrollOnFlash?: boolean;
  onDelete?: () => void;
  nameMaxLength?: number;
}

export default function AssetFolderCard({
  item,
  href,
  selection,
  onMenuOpenChange,
  onDuplicate,
  onRename,
  isBusy = false,
  isFlashing = false,
  scrollOnFlash = false,
  onDelete,
  nameMaxLength,
}: AssetFolderCardProps) {
  const { isEditing, startEditing, rename } = useCardRename(onRename);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <AssetCard
      isBusy={isBusy}
      isFlashing={isFlashing}
      scrollOnFlash={scrollOnFlash}
      name={item.name}
      href={href}
      shape='folder'
      selection={selection}
      isHighlighted={isEditing || isMenuOpen}
    >
      <AssetCardMedia aspect='library' isFramed={false}>
        <div className='absolute' style={LIBRARY_FOLDER_INSET}>
          <LibraryFolder previews={item.previews} tiles={item.tiles} fit={item.fit} />
        </div>
        {selection?.isChecked && (
          <span
            aria-hidden
            className='pointer-events-none absolute inset-0 z-1 rounded-2xl outline-2 outline-(--border-primary-default)'
          />
        )}
      </AssetCardMedia>

      <AssetCardFooter
        subtitle={item.countLabel}
        rename={{ ...rename, maxLength: nameMaxLength }}
        menu={
          <CardActionsMenu
            onOpenChange={(isOpen) => {
              setIsMenuOpen(isOpen);
              if (isOpen) closeActiveCardRename();
              onMenuOpenChange?.(isOpen);
            }}
            name={item.name}
            items={[
              { key: 'rename', label: 'Rename', onAction: startEditing },
              { key: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
              { key: 'delete', label: 'Delete', onAction: onDelete },
            ]}
          />
        }
      />
    </AssetCard>
  );
}
