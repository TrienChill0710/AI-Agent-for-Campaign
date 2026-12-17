'use client';

import type React from 'react';
import { Copy, Expand, ImageUp, Trash, Unlink } from 'lucide-react';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import ObjectMoreMenu, {
  type ObjectMoreMenuActions,
} from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';
import SharedLayerActionButton from '@/components/artwork/editor/toolbars/shared/SharedLayerActionButton';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';

interface PlaceholderToolbarProps {
  hasCustomImage: boolean;
  leading?: React.ReactNode;
  onTestWithImage?: () => void;
  onRemoveCustomImage?: () => void;
  removeButtonLabel?: string;
  testButtonLabel?: string;
  testButtonIcon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  isSharedLayer?: boolean;
  onCreateShareLayer?: () => void;
  onDetachShareLayer?: () => void;
  onFitToLayout?: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  moreActions: ObjectMoreMenuActions;
}

export default function PlaceholderToolbar({
  hasCustomImage,
  leading,
  onTestWithImage,
  onRemoveCustomImage,
  removeButtonLabel = 'Remove image',
  testButtonLabel = 'Upload image',
  testButtonIcon = ImageUp,
  isSharedLayer = false,
  onCreateShareLayer,
  onDetachShareLayer,
  onFitToLayout,
  onDelete,
  onDuplicate,
  moreActions,
}: PlaceholderToolbarProps): React.ReactElement {
  return (
    <ToolbarSurface
      className='pointer-events-auto flex h-12 items-center gap-2 px-2'
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className='flex items-center gap-1'>
        {leading}
        {hasCustomImage ? (
          <ToolbarButton
            icon={Unlink}
            ariaLabel={removeButtonLabel}
            label={removeButtonLabel}
            onClick={onRemoveCustomImage}
          />
        ) : onTestWithImage ? (
          <ToolbarButton
            icon={testButtonIcon}
            ariaLabel={testButtonLabel}
            label={testButtonLabel}
            onClick={onTestWithImage}
          />
        ) : null}
        <SharedLayerActionButton
          isSharedLayer={isSharedLayer}
          onCreate={onCreateShareLayer}
          onDetach={onDetachShareLayer}
        />
      </div>
      <div className='h-6 w-px bg-(--border-neutral-light)' />
      <div className='flex items-center gap-1'>
        {onFitToLayout ? (
          <ToolbarButton icon={Expand} ariaLabel='Fit to layout' onClick={onFitToLayout} />
        ) : null}
        <ToolbarButton icon={Trash} danger ariaLabel='Delete' onClick={onDelete} />
        <ToolbarButton icon={Copy} ariaLabel='Duplicate' onClick={onDuplicate} />
        <ObjectMoreMenu {...moreActions} />
      </div>
    </ToolbarSurface>
  );
}
