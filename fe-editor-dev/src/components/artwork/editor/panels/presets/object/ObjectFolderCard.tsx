import type React from 'react';
import {
  LibraryCard,
  LibraryFolderArt,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import { useObjectFolderPreviews } from '@/hooks/artwork/useArtworkObjectLibrary';
import type { ArtworkObjectFolder } from '@/stores/artwork/objectStore';

/** Folder art with the folder's newest object thumbnails peeking out (Manage modal card). */
export function ObjectFolderArt({ folder }: { folder: ArtworkObjectFolder }): React.ReactElement {
  return <LibraryFolderArt previews={useObjectFolderPreviews(folder)} />;
}

/**
 * Object panel folder tile: the same folder art as the image/vector library
 * chooser, with the folder's newest object thumbnails peeking out. A click opens it.
 */
export default function ObjectFolderCard({
  folder,
  onOpen,
}: {
  folder: ArtworkObjectFolder;
  onOpen: (folder: ArtworkObjectFolder) => void;
}): React.ReactElement {
  const previews = useObjectFolderPreviews(folder);
  return (
    <LibraryCard
      name={folder.name}
      previews={previews}
      count={folder.objectCount}
      ariaLabel={`Open folder ${folder.name}`}
      onClick={() => onOpen(folder)}
    />
  );
}
