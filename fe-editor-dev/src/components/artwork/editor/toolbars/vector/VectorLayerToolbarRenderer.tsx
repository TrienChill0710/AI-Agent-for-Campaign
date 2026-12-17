'use client';

import type React from 'react';
import { memo } from 'react';
import { Spline } from 'lucide-react';
import PlaceholderToolbar from '@/components/artwork/editor/toolbars/shared/PlaceholderToolbar';
import DynamicLayerToolbar from '@/components/artwork/editor/toolbars/shared/DynamicLayerToolbar';
import FloatingToolbarShell, {
  type FloatingToolbarAnchor,
} from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import { useMediaLayerToolbar } from '@/hooks/artwork/editor/useMediaLayerToolbar';
import { useArtworkVectorAssets } from '@/hooks/artwork/editor/useArtworkVectorAssets';
import { ACCEPTED_VECTOR_STRING } from '@/lib/artwork/vectorUploadValidation';
import { createVectorTestAssetConfig } from '@/lib/artwork/assets/vectorTestAssetConfig';
import { openAssetChooserForLayer } from '@/lib/artwork/openAssetChooserForLayer';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { ColorSwatchDot } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';

export interface VectorLayerToolbarRendererProps {
  kind: 'placeholder' | 'dynamic';
  selectedLayer: ArtworkVectorLayer;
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

export default memo(function VectorLayerToolbarRenderer({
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
}: VectorLayerToolbarRendererProps): React.ReactElement | null {
  const { uploadVector, deleteVector } = useArtworkVectorAssets();
  const {
    fileInputRef,
    openFilePicker,
    handleFileChange,
    handleRemoveTest: handleRemoveTestVector,
    handleRemoveDynamic: handleRemoveLibrary,
    fitToLayout,
    buildMoreActions,
    shouldHide,
    hasTestAsset,
    hasDynamicAsset,
  } = useMediaLayerToolbar({
    selectedLayer,
    activeLayoutId,
    primarySelectedLayerId,
    placeholder: createVectorTestAssetConfig({ uploadVector, deleteVector }),
    dynamic: {
      flag: 'library',
      clearKeys: [
        'library',
        'fillLibrary',
        'selectedCollections',
        'colorCollections',
        'allowAdjustColor',
      ],
      resetFields: { isMonochrome: false, colorMode: 'full', fill: undefined },
      hasCustom: (l) => l.config?.library != null,
    },
    onDelete,
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    reorderLayer,
  });

  const chooserKind = useAssetChooserStore((state) =>
    state.target?.layerId === selectedLayer.id ? state.target.kind : null,
  );
  const closeChooser = useAssetChooserStore((state) => state.closeChooser);
  const isChoosing = chooserKind === 'vector';
  const isChoosingColor = chooserKind === 'color';

  const toggleChooser = () => {
    if (isChoosing) closeChooser();
    else openAssetChooserForLayer('vector', selectedLayer.id);
  };

  const toggleColorChooser = () => {
    if (isChoosingColor) closeChooser();
    else openAssetChooserForLayer('color', selectedLayer.id);
  };

  const colorAction =
    selectedLayer.colorMode === 'single' && selectedLayer.fill ? (
      <ToolbarButton
        iconNode={<ColorSwatchDot color={selectedLayer.fill} size={20} />}
        ariaLabel='Color'
        label='Color'
        onClick={toggleColorChooser}
        selected={isChoosingColor}
      />
    ) : null;

  if (shouldHide) return null;

  if (kind === 'placeholder') {
    return (
      <FloatingToolbarShell anchor={anchor} toolbarRef={placeholderToolbarRef} visible>
        <input
          ref={fileInputRef}
          type='file'
          accept={ACCEPTED_VECTOR_STRING}
          className='sr-only'
          onChange={handleFileChange}
        />
        <PlaceholderToolbar
          hasCustomImage={hasTestAsset}
          leading={colorAction}
          testButtonLabel='Upload vector'
          removeButtonLabel='Remove vector'
          testButtonIcon={Spline}
          onTestWithImage={openFilePicker}
          onRemoveCustomImage={handleRemoveTestVector}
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
        leading={colorAction}
        chooseButtonLabel={hasDynamicAsset ? 'Change vector' : 'Choose vector'}
        isChoosing={isChoosing}
        onChoose={toggleChooser}
        onRemoveCustomImage={handleRemoveLibrary}
        removeButtonLabel='Remove vector'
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
});
