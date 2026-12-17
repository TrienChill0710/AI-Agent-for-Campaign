'use client';

import type React from 'react';
import { CircleMinus, Copy, Expand, ImagePlus, Trash } from 'lucide-react';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import ObjectMoreMenu, {
  type ObjectMoreMenuActions,
} from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';
import SharedLayerActionButton from '@/components/artwork/editor/toolbars/shared/SharedLayerActionButton';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';

interface DynamicLayerToolbarProps {
  hasCustomImage: boolean;
  leading?: React.ReactNode;
  afterSharedLayer?: React.ReactNode;
  chooseButtonLabel?: string;
  isChoosing?: boolean;
  onChoose?: () => void;
  onRemoveCustomImage?: () => void;
  removeButtonLabel?: string;
  isSharedLayer?: boolean;
  onCreateShareLayer?: () => void;
  onDetachShareLayer?: () => void;
  onFitToLayout?: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  moreActions: ObjectMoreMenuActions;
}

export default function DynamicLayerToolbar({
  hasCustomImage,
  leading,
  afterSharedLayer,
  chooseButtonLabel = 'Choose image',
  isChoosing = false,
  onChoose,
  onRemoveCustomImage,
  removeButtonLabel = 'Remove',
  isSharedLayer = false,
  onCreateShareLayer,
  onDetachShareLayer,
  onFitToLayout,
  onDelete,
  onDuplicate,
  moreActions,
}: DynamicLayerToolbarProps): React.ReactElement {
  const hasSharedLayerAction = Boolean(isSharedLayer ? onDetachShareLayer : onCreateShareLayer);
  const hasLeadingGroup =
    Boolean(leading) ||
    Boolean(afterSharedLayer) ||
    Boolean(onChoose) ||
    hasCustomImage ||
    hasSharedLayerAction;

  return (
    <ToolbarSurface
      className='pointer-events-auto flex h-12 items-center gap-2 px-2'
      onPointerDown={(event) => event.stopPropagation()}
    >
      {hasLeadingGroup ? (
        <>
          <div className='flex items-center gap-1'>
            {leading}
            {onChoose ? (
              <ToolbarButton
                icon={ImagePlus}
                ariaLabel={chooseButtonLabel}
                label={chooseButtonLabel}
                onClick={onChoose}
                selected={isChoosing}
              />
            ) : null}
            {hasCustomImage ? (
              <ToolbarButton
                icon={CircleMinus}
                ariaLabel={removeButtonLabel}
                label={removeButtonLabel}
                onClick={onRemoveCustomImage}
              />
            ) : null}
            <SharedLayerActionButton
              isSharedLayer={isSharedLayer}
              onCreate={onCreateShareLayer}
              onDetach={onDetachShareLayer}
            />
            {afterSharedLayer}
          </div>
          <div className='h-6 w-px bg-(--border-neutral-light)' />
        </>
      ) : null}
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
