'use client';

import type React from 'react';
import { useCallback } from 'react';
import { exitPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { useLayerConfigIdList } from '@/hooks/artwork/editor/useLayerConfigIdList';
import { usePersonalizeConfigUpdater } from '@/hooks/artwork/editor/usePersonalizeConfigUpdater';
import type { ChooserAssetType } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { usePersonalizeSourceCollections } from '@/hooks/artwork/editor/usePersonalizeSourceCollections';
import { openAssetChooserForLayer } from '@/lib/artwork/openAssetChooserForLayer';
import { resolveAssetLibraryId } from '@makeit-pod/core/personalization/library';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import CollectionSourcesSection from './CollectionSourcesSection';
import PersonalizeEmptyState from './PersonalizeEmptyState';
import PersonalizeHeader from './PersonalizeHeader';
import PersonalizeSection, { PersonalizeTabBody } from './PersonalizeSection';

export type DynamicMediaPersonalizeCopy = {
  title: string;
  description: string;
  sourcesLabel: string;
  emptyText: string;
  emptyAction: string;
};

export default function DynamicMediaPersonalizeTab({
  selectedLayoutId,
  selectedLayer,
  assetType,
  chooserKind,
  copy,
  children,
}: {
  selectedLayoutId: string | null;
  selectedLayer: ArtworkImageLayer | ArtworkVectorLayer | null;
  assetType: Exclude<ChooserAssetType, 'color'>;
  chooserKind: 'image' | 'vector';
  copy: DynamicMediaPersonalizeCopy;
  children?: React.ReactNode;
}): React.ReactElement | null {
  const { ids, toggle } = useLayerConfigIdList({
    selectedLayoutId,
    selectedLayer,
    key: 'selectedCollections',
  });
  const config = selectedLayer?.config;
  const allowUpload = config?.allowUpload !== false;
  const libraryId = resolveAssetLibraryId(config);
  const { collections, isLoading, isError } = usePersonalizeSourceCollections(
    assetType,
    allowUpload ? libraryId : null,
  );

  const updatePersonalize = usePersonalizeConfigUpdater({ selectedLayoutId, selectedLayer });
  const handleAllowUploadChange = useCallback(
    (value: boolean) => updatePersonalize({ allowUpload: value }),
    [updatePersonalize],
  );

  const layerId = selectedLayer?.id;
  const chooseFromLibrary = useCallback(() => {
    if (!layerId) return;
    exitPersonalizeMode();
    openAssetChooserForLayer(chooserKind, layerId);
  }, [chooserKind, layerId]);

  if (!selectedLayer) return null;

  if (libraryId === null) {
    return (
      <PersonalizeEmptyState
        topPadding='tight'
        text={copy.emptyText}
        actionLabel={copy.emptyAction}
        onPress={chooseFromLibrary}
      />
    );
  }

  return (
    <PersonalizeTabBody>
      <PersonalizeSection flushTop>
        <PersonalizeHeader
          title={copy.title}
          description={copy.description}
          isSelected={allowUpload}
          onChange={handleAllowUploadChange}
        />
        {allowUpload ? (
          <CollectionSourcesSection
            label={copy.sourcesLabel}
            assetType={assetType}
            libraryId={libraryId}
            collections={collections}
            isLoading={isLoading}
            isError={isError}
            selectedIds={ids}
            onToggle={toggle}
          />
        ) : null}
      </PersonalizeSection>
      {children}
    </PersonalizeTabBody>
  );
}
