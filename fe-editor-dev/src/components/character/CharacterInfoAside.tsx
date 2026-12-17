'use client';

import AssetInfoPanel, {
  type AssetElement,
  type AssetInfoPanelProps,
} from '@/components/assets/AssetInfoPanel';
import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import type { CharacterActions } from '@/hooks/character/useCharacterActions';
import type { CharacterItem } from '@/types/character.types';
import { formatDate } from '@/utils/assetDate.util';

interface CharacterInfoAsideProps {
  info?: CharacterItem;
  nameProps: Pick<AssetInfoPanelProps, 'name' | 'onNameChange' | 'onNameCommit' | 'onNameCancel'>;
  actions: CharacterActions;
  onClose: () => void;
  /** Runs once the shown item is deleted from the panel; closing the panel by default (US-13K). */
  onDeleted?: (item: CharacterItem) => void;
  /** A folder's characters (Frame 158); a single character shows no Elements. */
  elements?: AssetElement[];
  elementsLoading?: boolean;
  onSelectElement?: (id: AssetElement['id']) => void;
}

export default function CharacterInfoAside({
  info,
  nameProps,
  actions,
  onClose,
  onDeleted,
  elements,
  elementsLoading,
  onSelectElement,
}: CharacterInfoAsideProps) {
  if (!info) {
    return (
      <AssetInfoPanelMessage onClose={onClose}>
        Select a character to see the details
      </AssetInfoPanelMessage>
    );
  }

  const isFolder = info.kind === 'folder';

  return (
    <AssetInfoPanel
      {...nameProps}
      // Characters have no thumbnail of their own (US-13K/13L), so the panel shows the picture.
      thumbnail={{ src: isFolder ? info.previews?.[0] : info.imageUrl }}
      nameErrorLabel={isFolder ? 'Please type your folder name' : 'Please type your character name'}
      tags={actions.tags(info)}
      elements={isFolder ? elements : undefined}
      elementsLoading={isFolder ? elementsLoading : undefined}
      onSelectElement={isFolder ? onSelectElement : undefined}
      details={[
        ...(isFolder ? [{ label: 'Items', value: info.artworkCount }] : []),
        { label: 'Date created', value: formatDate(info.createdAt) },
        { label: 'Date modified', value: formatDate(info.updatedAt) },
      ]}
      deleteLabel={isFolder ? 'Delete folder' : 'Delete character'}
      onDelete={() => actions.remove([info], onDeleted ? () => onDeleted(info) : onClose)}
      onClose={onClose}
    />
  );
}
