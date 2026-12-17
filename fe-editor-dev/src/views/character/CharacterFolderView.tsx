'use client';

import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import { useQueryClient } from '@tanstack/react-query';
import { CHARACTER_QUERY_KEY } from '@/hooks/character/invalidateCharacterSurfaces';
import { useRouter } from 'next/navigation';
import { PanelRightOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import AssetPageFrame, { AssetToolbarButton } from '@/components/assets/AssetPageFrame';
import CharacterGrid from '@/components/character/CharacterGrid';
import CharacterInfoAside from '@/components/character/CharacterInfoAside';
import CharacterSearch from '@/components/character/CharacterSearch';
import EmptyState from '@/components/common/EmptyState';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import { assetSortOptions, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import { CHARACTER_HOME_TARGET } from '@/constants/character.constant';
import { routesConstant } from '@/constants/router.constant';
import { useCharacterActions } from '@/hooks/character/useCharacterActions';
import { useCharacterFolder } from '@/hooks/character/useCharacterFolder';
import { useCharacterList } from '@/hooks/character/useCharacterList';
import { useCharacterSearch } from '@/hooks/character/useCharacterSearch';
import { useCharacterSelection } from '@/hooks/character/useCharacterSelection';
import { useCloseOnEscape } from '@/hooks/character/useCloseOnEscape';
import { useFlashItems } from '@/hooks/character/useFlashItems';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';
import { assetSortQuery } from '@/utils/assetSort.util';
import { toCharacterItem } from '@/utils/character.util';

interface CharacterFolderViewProps {
  folderId: string;
}

export default function CharacterFolderView({ folderId }: CharacterFolderViewProps) {
  const folderRecordId = Number(folderId);
  const router = useRouter();
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [search, setSearch] = useState('');
  const searchMatches = useCharacterSearch(search, folderRecordId);

  const { folder } = useCharacterFolder(folderRecordId);
  const { items, isLoading, paging } = useCharacterList({
    folderId: folderRecordId,
    ...assetSortQuery(sortBy),
  });
  const queryClient = useQueryClient();
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const { items: rootItems, paging: movePaging } = useCharacterList({
    type: 'FOLDER',
    search: moveSearch,
    enabled: wantsMoveTargets,
  });
  const loadMoveTargets = () => {
    setWantsMoveTargets(true);
    queryClient.invalidateQueries({
      queryKey: [CHARACTER_QUERY_KEY, 'list', 'root'],
      refetchType: 'active',
    });
  };
  const actions = useCharacterActions();

  const infoPanel = useAssetInfoPanel(items, {
    onRename: (id, name) => {
      const item = items.find((entry) => entry.id === id);
      if (item) void actions.rename(item, name);
    },
  });
  useCloseOnEscape(infoPanel.showDetail, infoPanel.close);

  const folderItem = useMemo(() => (folder ? toCharacterItem(folder) : undefined), [folder]);
  const [folderDraft, setFolderDraft] = useState(folder?.name ?? '');
  useEffect(() => setFolderDraft(folder?.name ?? ''), [folder?.name]);
  const folderNameProps = {
    name: folderDraft,
    onNameChange: setFolderDraft,
    onNameCommit: () => {
      const next = folderDraft.trim();
      if (folderItem && next && next !== folderItem.name) void actions.rename(folderItem, next);
    },
    onNameCancel: () => setFolderDraft(folder?.name ?? ''),
  };
  const elements = useMemo(
    () => items.map((item) => ({ id: item.id, name: item.name, thumbnail: item.imageUrl })),
    [items],
  );

  const moveTargets = useMemo<MoveTarget[]>(
    () => [
      { id: CHARACTER_HOME_TARGET, name: 'Home' },
      ...rootItems
        .filter((item) => item.kind === 'folder' && item.recordId !== folderRecordId)
        .map((other) => ({ id: other.recordId, name: other.name, previews: other.previews })),
    ],
    [rootItems, folderRecordId],
  );

  const copies = useFlashItems();
  const selection = useCharacterSelection({
    items,
    actions,
    resolveTarget: (targetId) => (targetId === CHARACTER_HOME_TARGET ? null : Number(targetId)),
    onDuplicated: copies.flash,
  });

  const skeletonTiming = useSkeletonTiming(isLoading);
  return (
    <MoveTargetsProvider value={{ ...movePaging, onSearch: setMoveSearch }}>
      <AssetPageFrame
        isActionsDisabled={selection.isSelectionMode}
        scrollClassName='px-3'
        breadcrumbs={[
          { label: 'Characters', href: routesConstant.character },
          { label: folder?.name ?? 'Folder' },
        ]}
        search={
          <CharacterSearch
            placeholder='Search character...'
            className='w-60'
            matches={searchMatches}
            onQueryChange={setSearch}
          />
        }
        sort={<AssetSortDropdown options={assetSortOptions} value={sortBy} onChange={setSortBy} />}
        actions={
          <div className='flex items-center'>
            <AssetToolbarButton
              iconElement={<PanelRightOpen size={16} />}
              onPress={infoPanel.toggle}
            >
              Info
            </AssetToolbarButton>
          </div>
        }
        footer={
          <AssetSelectionFooter
            selection={selection}
            onDuplicate={() => void selection.duplicateSelected()}
            isBusy={selection.isDuplicating}
            onDelete={selection.removeSelected}
            move={{
              targets: moveTargets,
              onOpen: loadMoveTargets,
              scope: 'folder',
              onMove: selection.moveSelected,
            }}
          />
        }
        aside={
          infoPanel.showDetail &&
          !selection.isSelectionMode && (
            <CharacterInfoAside
              info={infoPanel.info ?? folderItem}
              nameProps={infoPanel.info ? infoPanel.nameProps : folderNameProps}
              actions={actions}
              onClose={infoPanel.close}
              onDeleted={(item) =>
                item.kind === 'folder' && item.recordId === folderRecordId
                  ? router.push(routesConstant.character)
                  : infoPanel.close()
              }
              elements={elements}
              elementsLoading={isLoading}
              onSelectElement={(id) => copies.flash([Number(id)])}
            />
          )
        }
      >
        {skeletonTiming.isPending ? (
          skeletonTiming.showSkeleton && (
            <AssetGridSkeleton level='items' count={folder?.characterCount} />
          )
        ) : infoPanel.list.length === 0 ? (
          <EmptyState icon={FolderEmpty} label='No character yet' />
        ) : (
          <AssetInfiniteScroll
            hasNextPage={paging.hasNextPage}
            isFetchingNextPage={paging.isFetchingNextPage}
            fetchNextPage={paging.fetchNextPage}
          >
            <CharacterGrid
              columns='item'
              items={infoPanel.list}
              actions={actions}
              selection={selection}
              copies={copies}
              moveTargets={moveTargets}
              onMoveOpen={loadMoveTargets}
              isActive={infoPanel.isActive}
              onViewInfo={infoPanel.open}
              onSelectionStart={infoPanel.close}
              onCharacterPress={(item) => () => infoPanel.open(item)}
            />
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
