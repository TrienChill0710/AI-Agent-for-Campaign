'use client';

import type React from 'react';
import ImageDynamicIcon from '@/assets/icons/image-dynamic.svg';
import ImagePlaceholderIcon from '@/assets/icons/image-placeholder.svg';
import ImageToolOnboarding from '@/components/artwork/editor/onboarding/ImageToolOnboarding';
import AssetPresetPanel from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetPresetPanel';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import type { PresetToolAction } from '@/components/artwork/editor/panels/presets/shared/PresetToolActions';
import { routesConstant } from '@/constants/router.constant';
import type { ImagePresetDragItem } from '@/hooks/artwork/editor/useArtworkPlaceImagePreset';
import { PLACEHOLDER_CANVAS_SRC } from '@/lib/artwork/imageInsertion';
import { openAssetChooserForLayer } from '@/lib/artwork/openAssetChooserForLayer';

const DYNAMIC_IMAGE_TUTORIAL_URL = 'https://www.youtube.com/';

const IMAGE_PANEL_CONFIG: AssetPanelConfig = {
  kind: 'image',
  assetType: 'clipart',
  itemStyle: 'card',
  title: 'Image',
  chooseTitle: 'Choose image',
  itemTabLabel: 'Clipart',
  emptyCollectionText: 'No images in this collection yet',
  thumbnailFit: 'cover',
  libraryListHref: routesConstant.clipartLibrary,
  libraryHref: routesConstant.libraryDetail,
  collectionHref: routesConstant.collectionDetail,
};

export interface ImagePresetPanelProps {
  onClose: () => void;
  onAddPreset: (
    src: string,
    kind?: 'image' | 'dynamic-image' | 'placeholder',
    name?: string,
  ) => string | null | Promise<string | null>;
  onImagePointerDown?: (item: ImagePresetDragItem, event: React.PointerEvent<HTMLElement>) => void;
}

export default function ImagePresetPanel({
  onClose,
  onAddPreset,
  onImagePointerDown,
}: ImagePresetPanelProps): React.ReactElement {
  const handleAddDynamic = async () => {
    const layerId = await onAddPreset('', 'dynamic-image', 'Dynamic image');
    if (layerId) openAssetChooserForLayer('image', layerId, { fromAddPanel: true });
  };

  const actions: PresetToolAction[] = [
    {
      key: 'dynamic-image',
      icon: <ImageDynamicIcon width={48} height={48} className='shrink-0' />,
      label: 'Add Dynamic Image',
      onClick: () => void handleAddDynamic(),
      onboardingOffsetY: 20,
      renderOnboarding: (onDismiss) => (
        <ImageToolOnboarding
          variant='dynamic-image'
          tutorialUrl={DYNAMIC_IMAGE_TUTORIAL_URL}
          onDismiss={onDismiss}
        />
      ),
    },
    {
      key: 'placeholder',
      icon: <ImagePlaceholderIcon width={48} height={48} className='shrink-0' />,
      label: 'Add Image Placeholder',
      onClick: () => void onAddPreset(PLACEHOLDER_CANVAS_SRC, 'placeholder', 'Image placeholder'),
      renderOnboarding: (onDismiss) => (
        <ImageToolOnboarding variant='placeholder' onDismiss={onDismiss} />
      ),
    },
  ];

  return (
    <AssetPresetPanel
      config={IMAGE_PANEL_CONFIG}
      ariaLabel='Image presets'
      actions={actions}
      onClose={onClose}
      onItemPointerDown={onImagePointerDown}
    />
  );
}
