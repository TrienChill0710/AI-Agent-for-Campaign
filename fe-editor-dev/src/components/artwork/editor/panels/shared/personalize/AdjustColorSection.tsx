'use client';

import type React from 'react';
import { useCallback } from 'react';
import { exitPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { useLayerConfigIdList } from '@/hooks/artwork/editor/useLayerConfigIdList';
import { usePersonalizeConfigUpdater } from '@/hooks/artwork/editor/usePersonalizeConfigUpdater';
import { usePersonalizeSourceCollections } from '@/hooks/artwork/editor/usePersonalizeSourceCollections';
import { openAssetChooserForLayer } from '@/lib/artwork/openAssetChooserForLayer';
import { resolveColorLibraryId } from '@makeit-pod/core/personalization/library';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import CollectionSourcesSection from './CollectionSourcesSection';
import PersonalizeEmptyState from './PersonalizeEmptyState';
import PersonalizeSection from './PersonalizeSection';
import PersonalizeToggleRow from './PersonalizeToggleRow';

export default function AdjustColorSection({
  selectedLayoutId,
  selectedLayer,
}: {
  selectedLayoutId: string | null;
  selectedLayer: ArtworkVectorLayer | null;
}): React.ReactElement | null {
  const updatePersonalize = usePersonalizeConfigUpdater({ selectedLayoutId, selectedLayer });
  const { ids, toggle } = useLayerConfigIdList({
    selectedLayoutId,
    selectedLayer,
    key: 'colorCollections',
  });
  const config = selectedLayer?.config;
  const allowUpload = config?.allowUpload !== false;
  const isSingleColor = selectedLayer?.colorMode === 'single';
  const allowAdjustColor = allowUpload && isSingleColor && config?.allowAdjustColor === true;
  const colorLibraryId = resolveColorLibraryId(config);
  const { collections, isLoading, isError } = usePersonalizeSourceCollections(
    'color',
    allowAdjustColor ? colorLibraryId : null,
  );

  const handleChange = useCallback(
    (value: boolean) => updatePersonalize({ allowAdjustColor: value }),
    [updatePersonalize],
  );

  const layerId = selectedLayer?.id;
  const chooseColor = useCallback(() => {
    if (!layerId) return;
    exitPersonalizeMode();
    openAssetChooserForLayer('color', layerId);
  }, [layerId]);

  if (!selectedLayer) return null;

  return (
    <PersonalizeSection>
      <PersonalizeToggleRow
        label='Allow adjust color'
        isSelected={allowAdjustColor}
        onChange={handleChange}
        isDisabled={!allowUpload || !isSingleColor}
        disabledHint='Switch to Single color mode and choose a color from the Library to enable this option.'
      />
      {allowAdjustColor ? (
        colorLibraryId === null ? (
          <PersonalizeEmptyState
            topPadding='none'
            text='Choose a color from your library to start personalizing.'
            actionLabel='Choose color'
            onPress={chooseColor}
          />
        ) : (
          <CollectionSourcesSection
            label='Color sources'
            assetType='color'
            libraryId={colorLibraryId}
            collections={collections}
            isLoading={isLoading}
            isError={isError}
            selectedIds={ids}
            onToggle={toggle}
          />
        )
      ) : null}
    </PersonalizeSection>
  );
}
