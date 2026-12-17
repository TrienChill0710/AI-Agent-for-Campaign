'use client';

import type React from 'react';
import AssetChooserCollectionView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCollectionView';
import AssetChooserLibraryView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserLibraryView';
import type { ChooserActions } from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserParts';
import AssetChooserRootView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserRootView';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import { useAssetChooserNavigation } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useAssetChooserNavigation';
import SearchField from '@/components/system/SearchField/SearchField';
import { routesConstant } from '@/constants/router.constant';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { imagePatternChoice, type PatternChoice } from '@/lib/artwork/patternChoice';

const PATTERN_PANEL_CONFIG: AssetPanelConfig = {
  assetType: 'pattern',
  title: 'Pattern',
  chooseTitle: 'Choose pattern',
  itemTabLabel: 'Pattern',
  emptyCollectionText: 'No patterns in this collection yet',
  thumbnailFit: 'cover',
  itemStyle: 'card',
  libraryListHref: routesConstant.pattern,
  libraryHref: routesConstant.patternDetail,
  collectionHref: routesConstant.patternCollectionDetail,
};

interface TextPatternLibrariesTabProps {
  selectedKey: string | null;
  onSelect: (choice: PatternChoice) => void;
}

export default function TextPatternLibrariesTab({
  selectedKey,
  onSelect,
}: TextPatternLibrariesTabProps): React.ReactElement {
  const nav = useAssetChooserNavigation();
  const { library, collection, libraryName, keyword } = nav;
  const level = collection ? 'collection' : library ? 'library' : 'root';

  const actions: ChooserActions = {
    config: PATTERN_PANEL_CONFIG,
    isItemSelected: (item) => !!item.src && item.src === selectedKey,
    chooseItem: (choice: LibraryAssetChoice) => {
      if (choice.src) onSelect(imagePatternChoice(choice.src, choice.name, null));
    },
    itemPointerDown: () => undefined,
    openLibrary: nav.openLibrary,
    openCollection: nav.openCollection,
  };

  return (
    <>
      <div className='shrink-0 border-b border-(--border-neutral-light) px-4 pt-5 pb-4.75'>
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
