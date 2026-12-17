'use client';

import type React from 'react';
import { MoreHorizontal } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';

export type ArtworkPageRowAction = 'rename' | 'duplicate' | 'delete';

interface ArtworkPageRowActionsMenuProps {
  /** Delete hidden when only 1 page remains (the backend always keeps one page). */
  canDelete: boolean;
  /** Another page request is in flight — actions wait for it. */
  isDisabled?: boolean;
  isMenuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  onAction: (action: ArtworkPageRowAction) => void;
}

/** Hover "…" → Rename / Duplicate / Delete page (hidden at 1 page). Figma: 9547:228902. */
export default function ArtworkPageRowActionsMenu({
  canDelete,
  isDisabled = false,
  isMenuOpen,
  onMenuOpenChange,
  onAction,
}: ArtworkPageRowActionsMenuProps): React.ReactElement {
  return (
    <MenuTrigger isOpen={isMenuOpen && !isDisabled} onOpenChange={onMenuOpenChange}>
      <IconButton
        icon={<MoreHorizontal size={16} aria-hidden='true' />}
        size='24'
        tooltip='Page actions'
        aria-label='Page actions'
        isDisabled={isDisabled}
        className='rounded-lg! bg-(--background-neutral-light-hover)!'
        onPress={() => onMenuOpenChange(!isMenuOpen)}
      />
      <Menu
        aria-label='Page actions'
        placement='bottom end'
        popoverClassName='border-0! shadow-(--effect-elevation-bottom-100)! w-45'
        className='min-w-0! gap-1!'
        onAction={(key) => onAction(key as ArtworkPageRowAction)}
      >
        <MenuItem id='rename'>Rename</MenuItem>
        <MenuItem id='duplicate'>Duplicate</MenuItem>
        {canDelete && <MenuItem id='delete'>Delete page</MenuItem>}
      </Menu>
    </MenuTrigger>
  );
}
