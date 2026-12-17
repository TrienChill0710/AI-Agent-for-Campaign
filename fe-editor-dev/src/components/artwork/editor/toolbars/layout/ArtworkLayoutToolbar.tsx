'use client';

import { PencilLine, Trash } from 'lucide-react';
import MaskIcon from '@/assets/icons/artwork/mask.svg';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import ArtworkLayoutMoreMenu from '@/components/artwork/editor/toolbars/layout/ArtworkLayoutMoreMenu';
import LayoutBackgroundSwatch from '@/components/artwork/editor/toolbars/layout/LayoutBackgroundSwatch';
import SharedLayerToolbarButton from '@/components/artwork/editor/toolbars/shared/SharedLayerToolbarButton';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

interface ArtworkLayoutToolbarProps {
  disableDelete: boolean;
  isCreateSharedLayerActive?: boolean;
  onCreateSharedLayer?: () => void;
  backgroundColor: ArtworkColor;
  isBackgroundPanelOpen?: boolean;
  onBackground?: () => void;
  onRenameLayout?: () => void;
  onAddMask?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onMore?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  canPaste?: boolean;
  onCopyProperties?: () => void;
  onPasteProperties?: () => void;
  canPasteProperties?: boolean;
  onToggleHidden?: () => void;
  onToggleLocked?: () => void;
  isHidden?: boolean;
  isLocked?: boolean;
}

export default function ArtworkLayoutToolbar({
  disableDelete,
  isCreateSharedLayerActive = false,
  onCreateSharedLayer,
  backgroundColor,
  isBackgroundPanelOpen = false,
  onBackground,
  onRenameLayout,
  onAddMask,
  onDuplicate,
  onDelete,
  onMore,
  onCopy,
  onPaste,
  canPaste,
  onCopyProperties,
  onPasteProperties,
  canPasteProperties,
  onToggleHidden,
  onToggleLocked,
  isHidden,
  isLocked,
}: ArtworkLayoutToolbarProps) {
  return (
    <ToolbarSurface className='h-12 px-2'>
      <div className='flex h-full items-center gap-2'>
        <div className='flex items-center gap-1'>
          {onCreateSharedLayer ? (
            <SharedLayerToolbarButton
              label='Create shared layer'
              active={isCreateSharedLayerActive}
              onClick={onCreateSharedLayer}
            />
          ) : null}
          <ToolbarButton
            iconNode={<LayoutBackgroundSwatch color={backgroundColor} />}
            label='Background'
            selected={isBackgroundPanelOpen}
            onClick={onBackground}
          />
          <ToolbarButton icon={PencilLine} label='Rename' onClick={onRenameLayout} />
          <ToolbarButton icon={MaskIcon} label='Add mask' onClick={onAddMask} />
        </div>

        <div className='h-6 w-px bg-(--border-neutral-light)' />

        <div className='flex items-center gap-1'>
          <ToolbarButton
            icon={Trash}
            onClick={onDelete}
            danger
            disabled={disableDelete}
            ariaLabel='Delete layout'
          />
          <ArtworkLayoutMoreMenu
            disableDelete={disableDelete}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onMore={onMore}
            onCopy={onCopy}
            onPaste={onPaste}
            canPaste={canPaste}
            onCopyProperties={onCopyProperties}
            onPasteProperties={onPasteProperties}
            canPasteProperties={canPasteProperties}
            onToggleHidden={onToggleHidden}
            onToggleLocked={onToggleLocked}
            isHidden={isHidden}
            isLocked={isLocked}
          />
        </div>
      </div>
    </ToolbarSurface>
  );
}
