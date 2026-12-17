'use client';

import type React from 'react';
import VectorDynamicIcon from '@/assets/icons/vector-dynamic.svg';
import VectorPlaceholderIcon from '@/assets/icons/vector-placeholder.svg';
import VectorToolOnboarding from '@/components/artwork/editor/onboarding/VectorToolOnboarding';
import AssetPresetPanel from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetPresetPanel';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import type { PresetToolAction } from '@/components/artwork/editor/panels/presets/shared/PresetToolActions';
import { routesConstant } from '@/constants/router.constant';
import type { VectorPresetDragItem } from '@/hooks/artwork/editor/useArtworkPlaceVectorPreset';
import { openAssetChooserForLayer } from '@/lib/artwork/openAssetChooserForLayer';

const DYNAMIC_VECTOR_TUTORIAL_URL = 'https://www.youtube.com/';
const VECTOR_PLACEHOLDER_TUTORIAL_URL = 'https://www.youtube.com/';

const VECTOR_PANEL_CONFIG: AssetPanelConfig = {
  kind: 'vector',
  assetType: 'vector',
  itemStyle: 'card',
  title: 'Vector',
  chooseTitle: 'Choose vector',
  itemTabLabel: 'Vector',
  emptyCollectionText: 'No vectors in this collection yet',
  thumbnailFit: 'contain',
  libraryListHref: routesConstant.vector,
  libraryHref: routesConstant.vectorDetail,
  collectionHref: routesConstant.vectorCollectionDetail,
};

export interface VectorPresetPanelProps {
  onClose: () => void;
  onAddVector: (
    src: string | undefined,
    kind: 'vector' | 'dynamic-vector' | 'placeholder',
    name?: string,
    isMonochrome?: boolean,
  ) => string | null | Promise<string | null>;
  onVectorPointerDown?: (
    item: VectorPresetDragItem,
    event: React.PointerEvent<HTMLElement>,
  ) => void;
}

export default function VectorPresetPanel({
  onClose,
  onAddVector,
  onVectorPointerDown,
}: VectorPresetPanelProps): React.ReactElement {
  const handleAddDynamic = async () => {
    const layerId = await onAddVector(undefined, 'dynamic-vector', 'Dynamic vector');
    if (layerId) openAssetChooserForLayer('vector', layerId, { fromAddPanel: true });
  };

  const actions: PresetToolAction[] = [
    {
      key: 'dynamic-vector',
      icon: (
        <div className='flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-(--background-primary-subtle)'>
          <VectorDynamicIcon width={48} height={48} />
        </div>
      ),
      label: 'Add Dynamic Vector',
      onClick: () => void handleAddDynamic(),
      onboardingOffsetY: 20,
      renderOnboarding: (onDismiss) => (
        <VectorToolOnboarding
          variant='dynamic-vector'
          tutorialUrl={DYNAMIC_VECTOR_TUTORIAL_URL}
          onDismiss={onDismiss}
        />
      ),
    },
    {
      key: 'placeholder',
      icon: (
        <div className='bg-vector-illus-blue flex size-12 shrink-0 items-center justify-center rounded-md'>
          <VectorPlaceholderIcon width={24} height={24} />
        </div>
      ),
      label: 'Add Vector Placeholder',
      onClick: () => void onAddVector(undefined, 'placeholder', 'Vector placeholder'),
      renderOnboarding: (onDismiss) => (
        <VectorToolOnboarding
          variant='placeholder'
          tutorialUrl={VECTOR_PLACEHOLDER_TUTORIAL_URL}
          onDismiss={onDismiss}
        />
      ),
    },
  ];

  return (
    <AssetPresetPanel
      config={VECTOR_PANEL_CONFIG}
      ariaLabel='Vector presets'
      actions={actions}
      onClose={onClose}
      onItemPointerDown={onVectorPointerDown}
    />
  );
}
