'use client';

import { Unlink } from 'lucide-react';
import type React from 'react';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import SharedLayerToolbarButton from '@/components/artwork/editor/toolbars/shared/SharedLayerToolbarButton';

type SharedLayerActionButtonProps = {
  isSharedLayer?: boolean;
  onCreate?: () => void;
  onDetach?: () => void;
  createLabel?: string;
  detachLabel?: string;
};

export default function SharedLayerActionButton({
  isSharedLayer = false,
  onCreate,
  onDetach,
  createLabel = 'Create shared layer',
  detachLabel = 'Detach shared layer',
}: SharedLayerActionButtonProps): React.ReactElement | null {
  if (isSharedLayer) {
    if (!onDetach) return null;
    return (
      <ToolbarButton icon={Unlink} ariaLabel={detachLabel} label={detachLabel} onClick={onDetach} />
    );
  }
  if (!onCreate) return null;
  return <SharedLayerToolbarButton label={createLabel} onClick={onCreate} />;
}
