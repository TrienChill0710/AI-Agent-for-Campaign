'use client';

import type React from 'react';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import PresetToolActions, {
  type PresetToolAction,
} from '@/components/artwork/editor/panels/presets/shared/PresetToolActions';
import AssetChooserView, {
  type AssetItemPointerDown,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserView';
import { chooserLocationFromConfig } from '@makeit-pod/core/personalization/library';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { assignChooserAsset } from '@/lib/artwork/assignChooserAsset';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import {
  type ArtworkImageLayer,
  isArtworkImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

const isMediaLayer = (
  layer: SelectableArtworkLayer,
): layer is ArtworkImageLayer | ArtworkVectorLayer =>
  isArtworkImageLayer(layer) || isArtworkVectorLayer(layer);

export interface AssetPresetPanelProps {
  config: AssetPanelConfig;
  ariaLabel: string;
  actions: PresetToolAction[];
  onClose: () => void;
  onItemPointerDown?: AssetItemPointerDown;
}

export default function AssetPresetPanel({
  config,
  ariaLabel,
  actions,
  onClose,
  onItemPointerDown,
}: AssetPresetPanelProps): React.ReactElement {
  const target = useAssetChooserStore((state) => state.target);
  const closeChooser = useAssetChooserStore((state) => state.closeChooser);
  const targetLibrary = useArtworkEditorStore((state) =>
    target
      ? findLayerInLayout(
          artworkLayerSet,
          state.layoutItems,
          target.layoutId,
          target.layerId,
          isMediaLayer,
        )?.config?.library
      : undefined,
  );
  const isChoosing = target?.kind === config.kind;

  const handleChoose = (choice: LibraryAssetChoice) => {
    if (target) void assignChooserAsset(target, choice);
  };

  return (
    <section
      className={`panel-width-260 flex flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) ${
        isChoosing ? 'editor-side-panel-height' : 'editor-side-panel-max-height'
      }`}
      data-panel
      aria-label={ariaLabel}
    >
      {isChoosing ? (
        <AssetChooserView
          config={config}
          initialLocation={chooserLocationFromConfig(targetLibrary)}
          onClose={target?.fromAddPanel ? closeChooser : onClose}
          onChoose={handleChoose}
          onItemPointerDown={onItemPointerDown}
        />
      ) : (
        <>
          <PresetPanelHeader className='shrink-0 pb-2.5' title={config.title} onClose={onClose} />
          <PresetToolActions actions={actions} />
        </>
      )}
    </section>
  );
}
