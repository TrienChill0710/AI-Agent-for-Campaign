'use client';

import { useRememberedCount, useRememberedKinds } from '@/hooks/assets/useKnownCount';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import AssetPageFrame, { AssetAddButton } from '@/components/assets/AssetPageFrame';
import CharacterGrid from '@/components/character/CharacterGrid';
import CharacterInfoAside from '@/components/character/CharacterInfoAside';
import CharacterSearch from '@/components/character/CharacterSearch';
import EmptyState from '@/components/common/EmptyState';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import NewFolderCard from '@/components/library/NewFolderCard';
import { assetSortOptions, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { useCharacterActions } from '@/hooks/character/useCharacterActions';
import { CHARACTER_QUERY_KEY } from '@/hooks/character/invalidateCharacterSurfaces';
import { useCharacterList } from '@/hooks/character/useCharacterList';
import { useCharacterSearch } from '@/hooks/character/useCharacterSearch';
import { useCharacterSelection } from '@/hooks/character/useCharacterSelection';
import { useCloseOnEscape } from '@/hooks/character/useCloseOnEscape';
import { useFlashItems } from '@/hooks/character/useFlashItems';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';
import { assetSortQuery } from '@/utils/assetSort.util';

export default function CharacterView() {
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [search, setSearch] = useState('');
  const searchMatches = useCharacterSearch(search);
  const { items, isLoading, paging } = useCharacterList(assetSortQuery(sortBy));
  const actions = useCharacterActions();
  const router = useRouter();
  const [isNaming, setIsNaming] = useState(false);

  const createFolder = async (name: string) => {
    const folder = await actions.createFolder(name);
    if (!folder) return false;
    router.push(routesConstant.characterFolder(folder.id));
    return true;
  };

  const infoPanel = useAssetInfoPanel(items, {
    onRename: (id, name) => {
      const item = items.find((entry) => entry.id === id);
      if (item) void actions.rename(item, name);
    },
  });
  useCloseOnEscape(infoPanel.showDetail, infoPanel.close);

  const queryClient = useQueryClient();
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const { items: folders, paging: movePaging } = useCharacterList({
    type: 'FOLDER',
    search: moveSearch,
    enabled: wantsMoveTargets,
  });
  const loadMoveTargets = () => {
    setWantsMoveTargets(true);
    queryClient.invalidateQueries({
      predicate: ({ queryKey }) =>
        queryKey[0] === CHARACTER_QUERY_KEY &&
        queryKey[2] === 'root' &&
        (queryKey[3] as { type?: string } | undefined)?.type === 'FOLDER',
    });
  };

  const moveTargets = useMemo<MoveTarget[]>(
    () =>
      folders
        .filter((item) => item.kind === 'folder')
        .map((folder) => ({ id: folder.recordId, name: folder.name, previews: folder.previews })),
    [folders],
  );

  const copies = useFlashItems();
  const selection = useCharacterSelection({
    items,
    actions,
    resolveTarget: (targetId) => Number(targetId),
    onDuplicated: copies.flash,
  });

  const skeletonTiming = useSkeletonTiming(isLoading);
  const skeletonCount = useRememberedCount('libraries:character', items.length, isLoading);
  const skeletonKinds = useRememberedKinds(
    'libraries:character',
    items.map((item) => (item.kind === 'folder' ? 'folder' : 'item')),
    isLoading,
  );
  return (
    <MoveTargetsProvider value={{ ...movePaging, onSearch: setMoveSearch }}>
      <AssetPageFrame
        isActionsDisabled={selection.isSelectionMode}
        scrollClassName='px-3'
        breadcrumbs={[{ label: 'Characters', href: routesConstant.character }]}
        search={
          <CharacterSearch
            placeholder='Search library, character...'
            className='w-60'
            matches={searchMatches}
            onQueryChange={setSearch}
            onSelectRootCharacter={infoPanel.open}
          />
        }
        sort={<AssetSortDropdown options={assetSortOptions} value={sortBy} onChange={setSortBy} />}
        actions={
          <div className='ml-0.5'>
            <AssetAddButton onPress={() => setIsNaming(true)} />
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
              scope: 'folder',
              onOpen: loadMoveTargets,
              onMove: selection.moveSelected,
            }}
          />
        }
        aside={
          infoPanel.showDetail &&
          !selection.isSelectionMode && (
            <CharacterInfoAside
              info={infoPanel.info}
              nameProps={infoPanel.nameProps}
              actions={actions}
              onClose={infoPanel.close}
            />
          )
        }
      >
        {skeletonTiming.isPending ? (
          skeletonTiming.showSkeleton && (
            <AssetGridSkeleton level='libraries' count={skeletonCount} kinds={skeletonKinds} />
          )
        ) : infoPanel.list.length === 0 && !isNaming ? (
          <EmptyState icon={FolderEmpty} label='No character yet' />
        ) : (
          <AssetInfiniteScroll
            hasNextPage={paging.hasNextPage}
            isFetchingNextPage={paging.isFetchingNextPage}
            fetchNextPage={paging.fetchNextPage}
          >
            <CharacterGrid
              items={infoPanel.list}
              leading={
                isNaming && (
                  <NewFolderCard
                    defaultName='Untitled folder'
                    isCreating={actions.isPending}
                    onCancel={() => setIsNaming(false)}
                    onCreate={createFolder}
                  />
                )
              }
              actions={actions}
              selection={selection}
              copies={copies}
              moveTargets={moveTargets}
              onMoveOpen={loadMoveTargets}
              isActive={infoPanel.isActive}
              onViewInfo={infoPanel.open}
              onSelectionStart={infoPanel.close}
              folderHref={(item) => routesConstant.characterFolder(item.recordId)}
              onCharacterPress={(item) => () => infoPanel.open(item)}
            />
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
