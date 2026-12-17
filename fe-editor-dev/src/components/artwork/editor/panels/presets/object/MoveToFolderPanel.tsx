'use client';

import type React from 'react';
import MoveToFolderPanelBase from '@/components/artwork/MoveToFolderPanelBase';
import type { ArtworkObjectFolder } from '@/stores/artwork/objectStore';

interface MoveToFolderPanelProps {
  moveFolderId: string | null;
  folders: ArtworkObjectFolder[];
  objectCounts: Record<string, number>;
  onClose: () => void;
  onCreateFolder: () => void;
  onMoveFolderChange: (folderId: string) => void;
  onSubmit: () => void;
  withinPopover?: boolean;
}

export default function MoveToFolderPanel({
  folders,
  objectCounts,
  ...rest
}: MoveToFolderPanelProps): React.ReactElement {
  const rows = folders.map((folder) => ({
    key: folder.id,
    name: folder.name,
    count: objectCounts[folder.id] ?? 0,
  }));

  return <MoveToFolderPanelBase folders={rows} countNoun='Objects' {...rest} />;
}
