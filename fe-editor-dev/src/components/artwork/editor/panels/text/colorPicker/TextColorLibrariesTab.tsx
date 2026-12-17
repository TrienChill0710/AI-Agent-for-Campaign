'use client';

import type React from 'react';
import { COLOR_PANEL_CONFIG } from '@/components/artwork/editor/panels/presets/color/ColorChooserPanel';
import AssetChooserCollectionView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCollectionView';
import AssetChooserLibraryView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserLibraryView';
import type { ChooserActions } from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserParts';
import AssetChooserRootView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserRootView';
import { useAssetChooserNavigation } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useAssetChooserNavigation';
import SearchField from '@/components/system/SearchField/SearchField';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { isSameColor } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';

interface TextColorLibrariesTabProps {
  selected: ArtworkColor | undefined;
  onChoose: (color: ArtworkColor) => void;
}

export default function TextColorLibrariesTab({
  selected,
  onChoose,
}: TextColorLibrariesTabProps): React.ReactElement {
  const nav = useAssetChooserNavigation();
  const { library, collection, libraryName, keyword } = nav;
  const level = collection ? 'collection' : library ? 'library' : 'root';

  const actions: ChooserActions = {
    config: COLOR_PANEL_CONFIG,
    isItemSelected: (item) => !!item.fill && isSameColor(selected, item.fill),
    chooseItem: (choice: LibraryAssetChoice) => {
      if (choice.fill) onChoose(choice.fill);
    },
    itemPointerDown: () => undefined,
    openLibrary: nav.openLibrary,
    openCollection: nav.openCollection,
    hideStripEndButton: true,
    refineFolderPalettes: true,
  };

  return (
    <>
      <div className='shrink-0 border-b border-(--border-neutral-light) px-4 pb-4.75 pt-5'>
        <SearchField
          aria-label='Search libraries'
          placeholder={
            level === 'collection'
              ? 'Search in this collection...'
              : level === 'library'
                ? 'Search in this library...'
                : 'Search all libraries...'
          }
          value={nav.query}
          onChange={nav.setQuery}
          size='small'
        />
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto'>
        {library && collection ? (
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
