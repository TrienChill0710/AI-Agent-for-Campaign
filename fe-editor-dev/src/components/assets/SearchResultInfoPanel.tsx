'use client';

import { PanelRightOpen } from 'lucide-react';
import { useState } from 'react';
import AssetInfoPanel from '@/components/assets/AssetInfoPanel';
import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import { AssetToolbarButton } from '@/components/assets/AssetPageFrame';
import { itemThumbnailFileRule } from '@/components/library/ChangeThumbnailModal';
import PaletteStripes, { PALETTE_PANEL } from '@/components/color/PaletteStripes';
import { usePaletteStripesUrl } from '@/hooks/color/usePaletteStripesUrl';
import { useCollectionCardActions } from '@/hooks/assets/useCollectionCardActions';
import { useCollectionTagActions } from '@/hooks/assets/useCollectionTagActions';
import type { AssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultItemActions } from '@/hooks/assets/useSearchResultItemActions';
import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';
import { useCollection } from '@/hooks/collection/useCollection';
import type { AssetListSearchRow } from '@/lib/services/assetListSearch.service';
import { formatDate } from '@/utils/assetDate.util';
import { mediaUrls } from '@/utils/libraryAsset.util';
import { cropFromRecord } from '@/utils/thumbnailFields.util';

const rowKey = (row: AssetListSearchRow) => `${row.kind}-${row.id}`;

function useNameDraft(current: string, rename: (name: string) => unknown) {
  const [draft, setDraft] = useState(current);
  const [base, setBase] = useState(current);
  if (current !== base) {
    setBase(current);
    setDraft(current);
  }
  return {
    name: draft,
    onNameChange: setDraft,
    onNameCommit: () => {
      const next = draft.trim();
      if (next && next !== current) void rename(next);
    },
    onNameCancel: () => setDraft(current),
  };
}

function CollectionInfo({
  row,
  type,
  itemNoun,
  onClose,
}: {
  row: AssetListSearchRow;
  type: AssetListSearch['type'];
  itemNoun: string;
  onClose: () => void;
}) {
  const libraryId = row.libraryId ?? 0;
  const { collection } = useCollection(libraryId, row.id);
  const actions = useCollectionCardActions(libraryId);
  const thumbnail = useChangeCollectionThumbnail({ libraryId });
  const tags = useCollectionTagActions(libraryId);
  const name = useNameDraft(collection?.name ?? row.name, (next) => actions.rename(row.id, next));
  const isPalette = type === 'color';
  const colors = collection?.colorCodes ?? [];
  const thumbnailUrl = collection?.thumbnailMedia?.fileUrl;
  const stripesUrl = usePaletteStripesUrl(colors, row.name, isPalette && !thumbnailUrl);

  return (
    <AssetInfoPanel
      {...name}
      thumbnail={{
        src: isPalette ? thumbnailUrl : (thumbnailUrl ?? mediaUrls(row.previewItems)[0]),
        ...(isPalette && {
          source: stripesUrl,
          preview: !thumbnailUrl && <PaletteStripes colors={colors} size={PALETTE_PANEL} />,
        }),
        onSave: (value) => thumbnail.changeThumbnail(row.id, value),
        crop: cropFromRecord(collection),
        isSaving: thumbnail.isSavingThumbnail,
        picker:
          type === 'color'
            ? undefined
            : {
                noun: itemNoun,
                collectionName: row.name,
                source: { type, libraryId, collectionId: row.id },
              },
      }}
      nameErrorLabel='Please type your collection name'
      tags={tags(collection)}
      details={[
        { label: 'Items', value: collection?.itemsCount ?? row.itemsCount },
        { label: 'Date created', value: formatDate(collection?.createdAt) },
        { label: 'Date modified', value: formatDate(collection?.updatedAt) },
      ]}
      onClose={onClose}
    />
  );
}

function ItemInfo({
  row,
  itemNoun,
  onClose,
}: {
  row: AssetListSearchRow;
  itemNoun: string;
  onClose: () => void;
}) {
  const actions = useSearchResultItemActions(row, itemNoun);
  const name = useNameDraft(row.name, actions.rename);

  return (
    <AssetInfoPanel
      {...name}
      thumbnail={{
        src: row.thumbnailMedia?.fileUrl ?? row.media?.fileUrl,
        source: row.media?.fileUrl,
        onSave: actions.changeThumbnail,
        fileRule: itemThumbnailFileRule(row.assetType),
      }}
      nameErrorLabel={`Please type your ${itemNoun} name`}
      details={[
        { label: 'Date created', value: formatDate(row.createdAt) },
        { label: 'Date modified', value: formatDate(row.updatedAt) },
      ]}
      deleteLabel={`Delete ${itemNoun}`}
      onDelete={actions.remove}
      onClose={onClose}
    />
  );
}

export function useSearchResultsInfo(search: AssetListSearch, itemNoun: string) {
  const [isOpen, setIsOpen] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const selected = search.rows.find((row) => rowKey(row) === key) ?? null;

  const close = () => {
    setIsOpen(false);
    setKey(null);
  };

  return {
    isOpen,
    selectedKey: selected ? rowKey(selected) : null,
    select: (row: AssetListSearchRow) => {
      setKey(rowKey(row));
      setIsOpen(true);
    },
    button: (
      <AssetToolbarButton
        iconElement={<PanelRightOpen size={16} />}
        onPress={() => (isOpen ? close() : setIsOpen(true))}
      >
        Info
      </AssetToolbarButton>
    ),
    panel: !isOpen ? null : !selected ? (
      <AssetInfoPanelMessage onClose={close}>
        Select a collection or {itemNoun} to see the details
      </AssetInfoPanelMessage>
    ) : selected.kind === 'collection' ? (
      <CollectionInfo
        key={rowKey(selected)}
        row={selected}
        type={search.type}
        itemNoun={itemNoun}
        onClose={close}
      />
    ) : (
      <ItemInfo key={rowKey(selected)} row={selected} itemNoun={itemNoun} onClose={close} />
    ),
  };
}

export type SearchResultsInfo = ReturnType<typeof useSearchResultsInfo>;
export { rowKey as searchResultKey };
