'use client';

import type React from 'react';
import DistortTransformIcon from '@/assets/icons/DistortTransform';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';

interface FloatingArtworkTextToolbarProps {
  isTransformActive: boolean;
  onEnterTransform: () => void;
}

export const FloatingArtworkTextToolbar: React.FC<FloatingArtworkTextToolbarProps> = ({
  isTransformActive,
  onEnterTransform,
}) => {
  // Per US-07B AC6, the floating toolbar is hidden while Adjust Handle Mode
  // (transform) is active. It reappears when the user exits the mode
  // (click outside → auto-save + exit + close panel, or Reset).
  if (isTransformActive) return null;
  return (
    <ToolbarSurface className='pointer-events-auto flex h-12 items-center gap-2 px-2'>
      <ToolbarButton icon={DistortTransformIcon} label='Transform' onClick={onEnterTransform} />
    </ToolbarSurface>
  );
};
