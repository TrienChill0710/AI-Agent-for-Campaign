'use client';

import type React from 'react';
import Divider from '@/components/common/Divider';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import AssetChooserCollectionView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCollectionView';
import AssetChooserLibraryView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserLibraryView';
import type { ChooserActions } from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserParts';
import AssetChooserRootView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserRootView';
import type { ChooserLocation } from '@makeit-pod/core/personalization/library';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import { useAssetChooserNavigation } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useAssetChooserNavigation';
import { LIBRARY_SEARCH_MAX_LENGTH } from '@/constants/assets.constant';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';

export type AssetItemPointerDown = (
  choice: LibraryAssetChoice,
  event: React.PointerEvent<HTMLElement>,
) => void;

export interface AssetChooserViewProps {
  config: AssetPanelConfig;
  /** Replaces the header title (e.g. a back button + title when nested in a picker). */
  titleNode?: React.ReactNode;
  headerExtra?: React.ReactNode;
  content?: React.ReactNode;
  initialLocation?: ChooserLocation;
  isItemSelected?: (choice: LibraryAssetChoice) => boolean;
  onClose: () => void;
  onChoose: (choice: LibraryAssetChoice) => void;
  onItemPointerDown?: AssetItemPointerDown;
}

export default function AssetChooserView({
  config,
  titleNode,
  headerExtra,
  content,
  initialLocation,
  isItemSelected,
  onClose,
  onChoose,
  onItemPointerDown,
}: AssetChooserViewProps): React.ReactElement {
  const nav = useAssetChooserNavigation(initialLocation);
  const { library, collection, libraryName, keyword } = nav;

  const withLibraryName = (choice: LibraryAssetChoice) => ({
    ...choice,
    libraryName: choice.libraryName ?? libraryName,
  });

  const actions: ChooserActions = {
    config,
    isItemSelected,
    chooseItem: (choice) => onChoose(withLibraryName(choice)),
    itemPointerDown: (choice) =>
      onItemPointerDown
        ? (event: React.PointerEvent<HTMLElement>) =>
            onItemPointerDown(withLibraryName(choice), event)
        : undefined,
    openLibrary: nav.openLibrary,
    openCollection: nav.openCollection,
  };

  const level = collection ? 'collection' : library ? 'library' : 'root';

  return (
    <>
      <PresetPanelHeader
        className='shrink-0 pb-5'
        title={config.chooseTitle}
        titleNode={titleNode}
        onClose={onClose}
        belowTitle={headerExtra}
        showSearch={!content}
        searchValue={nav.query}
        onSearchChange={nav.setQuery}
        searchPlaceholder={
          level === 'collection'
            ? 'Search in this collection...'
            : level === 'library'
              ? 'Search in this library...'
              : 'Search all libraries...'
        }
        searchAriaLabel={
          level === 'collection'
            ? 'Search in this collection'
            : level === 'library'
              ? 'Search in this library'
              : 'Search all libraries'
        }
        searchSize='small'
        searchMaxLength={LIBRARY_SEARCH_MAX_LENGTH}
      />
      <Divider />
      <div className='h-full min-h-0 w-full flex-1 overflow-y-scroll'>
        {content ? (
          content
        ) : library && collection ? (
          <AssetChooserCollectionView
            library={library}
            libraryName={libraryName}
            collection={collection}
            keyword={keyword}
            onBack={nav.goBack}
            actions={actions}
          />
        ) : library ? (
          <AssetChooserLibraryView
            library={library}
            libraryName={libraryName}
            keyword={keyword}
            onBack={nav.goBack}
            actions={actions}
          />
        ) : (
          <AssetChooserRootView
            keyword={keyword}
            filter={nav.filter}
            onFilterChange={nav.setFilter}
            actions={actions}
          />
        )}
      </div>
    </>
  );
}
