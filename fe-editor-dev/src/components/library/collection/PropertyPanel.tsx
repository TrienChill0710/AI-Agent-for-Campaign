'use client';

import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import type { ThumbnailPicker } from '@/components/library/ChangeThumbnailModal';
import PropertyPanelContent from '@/components/library/collection/PropertyPanelContent';
import { usePropertyPanelActions } from '@/components/library/collection/usePropertyPanelActions';
import { usePropertyPanelSelection } from '@/components/library/collection/usePropertyPanelSelection';

interface PropertyPanelProps {
  libraryId: number;
  /** Shown while nothing on this screen is selected. */
  emptyMessage: string;
  onClose?: () => void;
  /** The open collection's cliparts, for the thumbnail editor's Choose button. */
  thumbnailPicker?: ThumbnailPicker;
  /** US-13F: the panel's delete link runs the card menu's delete, which also closes the panel. */
  onDeleteClipart?: (id: number, name: string) => void;
}

export default function PropertyPanel({
  libraryId,
  emptyMessage,
  onClose,
  thumbnailPicker,
  onDeleteClipart,
}: PropertyPanelProps) {
  const { selection, clearSelection, isForeignSelection, collectionData, clipartData, isLoading } =
    usePropertyPanelSelection(libraryId);

  const { handleAddTag, handleRemoveTag, handleDeleteTag, handleSelectTag, handleDelete } =
    usePropertyPanelActions({ libraryId, selection, collectionData, clearSelection });

  if (!selection.type || !selection.id || isForeignSelection) {
    return <AssetInfoPanelMessage onClose={onClose}>{emptyMessage}</AssetInfoPanelMessage>;
  }

  if (isLoading) {
    return (
      <AssetInfoPanelMessage onClose={onClose} hasIllustration={false}>
        Loading...
      </AssetInfoPanelMessage>
    );
  }

  return (
    <PropertyPanelContent
      key={`${selection.type}-${selection.id}-${collectionData?.name || clipartData?.name}`}
      type={selection.type}
      collectionData={collectionData}
      clipartData={clipartData}
      libraryId={libraryId}
      thumbnailPicker={thumbnailPicker}
      onAddTag={handleAddTag}
      onRemoveTag={handleRemoveTag}
      onDeleteTag={handleDeleteTag}
      onSelectTag={handleSelectTag}
      onDelete={() => {
        if (onDeleteClipart && selection.id) onDeleteClipart(selection.id, clipartData?.name ?? '');
        else handleDelete();
      }}
      onClose={
        onClose &&
        (() => {
          clearSelection();
          onClose();
        })
      }
    />
  );
}
