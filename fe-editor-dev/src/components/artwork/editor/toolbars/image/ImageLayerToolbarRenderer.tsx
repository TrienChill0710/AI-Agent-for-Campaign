'use client';

import type React from 'react';
import PlaceholderToolbar from '@/components/artwork/editor/toolbars/shared/PlaceholderToolbar';
import DynamicLayerToolbar from '@/components/artwork/editor/toolbars/shared/DynamicLayerToolbar';
import FloatingToolbarShell, {
  type FloatingToolbarAnchor,
} from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { useMediaLayerToolbar } from '@/hooks/artwork/editor/useMediaLayerToolbar';
import { ACCEPTED_IMAGE_STRING } from '@/lib/artwork/imageUploadValidation';
import { openAssetChooserForLayer } from '@/lib/artwork/openAssetChooserForLayer';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import { IMAGE_TEST_ASSET_CONFIG } from '@/lib/artwork/assets/imageTestAssetConfig';

export interface ImageLayerToolbarRendererProps {
  kind: 'placeholder' | 'dynamic';
  selectedLayer: ArtworkImageLayer;
  activeLayoutId: string;
  primarySelectedLayerId: string | null;
  anchor: FloatingToolbarAnchor;
  placeholderToolbarRef: React.RefObject<HTMLDivElement | null>;
  dynamicToolbarRef: React.RefObject<HTMLDivElement | null>;
  onDelete: () => void;
  onCopy: () => void;
  onPaste: () => void;
  canPaste: boolean;
  onDuplicate: () => void;
  isSharedLayer?: boolean;
  onCreateShareLayer?: () => void;
  onDetachShareLayer?: () => void;
  reorderLayer: (
    layoutId: string,
    layerId: string,
    position: 'front' | 'forward' | 'backward' | 'back',
  ) => void;
}

export default function ImageLayerToolbarRenderer({
  kind,
  selectedLayer,
  activeLayoutId,
  primarySelectedLayerId,
  anchor,
  placeholderToolbarRef,
  dynamicToolbarRef,
  onDelete,
  onCopy,
  onPaste,
  canPaste,
  onDuplicate,
  isSharedLayer,
  onCreateShareLayer,
  onDetachShareLayer,
  reorderLayer,
}: ImageLayerToolbarRendererProps): React.ReactElement | null {
  const {
    fileInputRef,
    openFilePicker,
    handleFileChange,
    handleRemoveTest: handleRemoveTestImage,
    handleRemoveDynamic: handleRemoveCustomDynamicImage,
    fitToLayout,
    buildMoreActions,
    shouldHide,
    hasTestAsset,
    hasDynamicAsset,
  } = useMediaLayerToolbar({
    selectedLayer,
    activeLayoutId,
    primarySelectedLayerId,
    placeholder: IMAGE_TEST_ASSET_CONFIG,
    dynamic: {
      flag: 'customDynamicImage',
      clearKeys: ['customDynamicImage', 'dynamicDefaultSrc', 'library', 'selectedCollections'],
      hasCustom: (l) => l.config?.customDynamicImage === true,
    },
    onDelete,
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    reorderLayer,
  });

  const isChoosing = useAssetChooserStore((state) => state.target?.layerId === selectedLayer.id);
  const closeChooser = useAssetChooserStore((state) => state.closeChooser);

  const toggleChooser = () => {
    if (isChoosing) closeChooser();
    else openAssetChooserForLayer('image', selectedLayer.id);
  };

  if (shouldHide) return null;

  if (kind === 'placeholder') {
    return (
      <FloatingToolbarShell anchor={anchor} toolbarRef={placeholderToolbarRef} visible>
        <input
          ref={fileInputRef}
          type='file'
          accept={ACCEPTED_IMAGE_STRING}
          className='sr-only'
          onChange={handleFileChange}
        />
        <PlaceholderToolbar
          hasCustomImage={hasTestAsset}
          onTestWithImage={openFilePicker}
          onRemoveCustomImage={handleRemoveTestImage}
          onFitToLayout={fitToLayout}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          isSharedLayer={isSharedLayer}
          onCreateShareLayer={onCreateShareLayer}
          onDetachShareLayer={onDetachShareLayer}
          moreActions={buildMoreActions()}
        />
      </FloatingToolbarShell>
    );
  }

  return (
    <FloatingToolbarShell anchor={anchor} toolbarRef={dynamicToolbarRef} visible>
      <DynamicLayerToolbar
        hasCustomImage={hasDynamicAsset}
        chooseButtonLabel={hasDynamicAsset ? 'Change image' : 'Choose image'}
        isChoosing={isChoosing}
        onChoose={toggleChooser}
        onRemoveCustomImage={handleRemoveCustomDynamicImage}
        removeButtonLabel='Remove image'
        onFitToLayout={fitToLayout}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        isSharedLayer={isSharedLayer}
        onCreateShareLayer={onCreateShareLayer}
        onDetachShareLayer={onDetachShareLayer}
        moreActions={buildMoreActions()}
      />
    </FloatingToolbarShell>
  );
}
