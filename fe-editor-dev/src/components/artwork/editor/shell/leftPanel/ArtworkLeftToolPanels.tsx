'use client';

import type React from 'react';
import { memo, useEffect, useState } from 'react';
import { layerUIForKind } from '@/components/artwork/editor/layers/layerUIOf';
import ElementPresetPanel, {
  type ElementPresetType,
} from '@/components/artwork/editor/panels/presets/element/ElementPresetPanel';
import ImagePresetPanel from '@/components/artwork/editor/panels/presets/image/ImagePresetPanel';
import VectorPresetPanel from '@/components/artwork/editor/panels/presets/vector';
import ColorChooserPanel from '@/components/artwork/editor/panels/presets/color/ColorChooserPanel';
import TextPresetPanel from '@/components/artwork/editor/panels/presets/text/TextPresetPanel';
import ArtworkObjectPanel from '@/components/artwork/editor/panels/presets/object/ArtworkObjectPanel';
import LayerPresetPanel from '@/components/artwork/editor/panels/presets/layer/LayerPresetPanel';
import CreateSharedLayerPanel from '@/components/artwork/editor/panels/presets/sharedLayer/CreateSharedLayerPanel';
import { useArtworkTextInsertion } from '@/hooks/artwork/editor/useArtworkTextInsertion';
import { useImagePresetPlacement } from '@/hooks/artwork/editor/useImagePresetPlacement';
import { useVectorPresetPlacement } from '@/hooks/artwork/editor/useVectorPresetPlacement';
import { useArtworkElementPlacement } from '@/hooks/artwork/editor/useArtworkElementPlacement';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';
import type { ImagePresetDragItem } from '@/hooks/artwork/editor/useArtworkPlaceImagePreset';
import type { VectorPresetDragItem } from '@/hooks/artwork/editor/useArtworkPlaceVectorPreset';
import type { PresetPanelType } from '@/hooks/artwork/editor/useArtworkPanelState';

const PANEL_POSITION = 'absolute left-23 top-20 z-20';
const SHARED_LAYER_PANEL_POSITION = 'absolute left-23.5 top-20 z-20';

type ArtworkLeftToolPanelsProps = {
  activePanel: PresetPanelType | null;
  onClosePanel: () => void;
  sharedLayerPickLayoutId: string | null;
  onExitSharedLayerPick: () => void;
  onCreateSharedLayers: (layerIds: string[], layoutId: string) => void;
  onManageObjects: () => void;
  onSelectObject: (object: ArtworkObjectItem) => void;
  onObjectPointerDown: (
    object: ArtworkObjectItem,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
  onImagePointerDown?: (item: ImagePresetDragItem, event: React.PointerEvent<HTMLElement>) => void;
  onVectorPointerDown?: (
    item: VectorPresetDragItem,
    event: React.PointerEvent<HTMLElement>,
  ) => void;
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
  viewportSize: { width: number; height: number };
  cancelTextPlacement: () => void;
  beginTextPlacement: () => void;
};

function ArtworkLeftToolPanels({
  activePanel,
  onClosePanel,
  sharedLayerPickLayoutId,
  onExitSharedLayerPick,
  onCreateSharedLayers,
  onManageObjects,
  onSelectObject,
  onObjectPointerDown,
  onImagePointerDown,
  onVectorPointerDown,
  resolveInsertTargetBoard,
  viewportSize,
  cancelTextPlacement,
  beginTextPlacement,
}: ArtworkLeftToolPanelsProps): React.ReactElement {
  const { addPlainText, addSpecialText, addWavePresetText } = useArtworkTextInsertion({
    resolveInsertTargetBoard,
    cancelTextPlacement,
    beginTextPlacement,
    viewportSize,
  });

  const { addPresetAtCenter } = useImagePresetPlacement(resolveInsertTargetBoard, viewportSize);

  const { addVectorAtCenter } = useVectorPresetPlacement(resolveInsertTargetBoard, viewportSize);

  const { handleSelectElement } = useArtworkElementPlacement({
    cancelTextPlacement,
    resolveInsertTargetBoard,
    viewportSize,
  });

  const handleCloseTextPreset = () => {
    onClosePanel();
    cancelTextPlacement();
  };

  // A kind with its own insert panel (QR code) opens it from the Element menu; the others
  // insert on click as before. Leaving the Element menu forgets the open kind panel.
  const [elementPanelKind, setElementPanelKind] = useState<ElementPresetType | null>(null);
  useEffect(() => {
    if (activePanel !== 'element') setElementPanelKind(null);
  }, [activePanel]);
  const ElementInsertPanel = elementPanelKind
    ? layerUIForKind(elementPanelKind)?.insert?.panel
    : undefined;

  const handleElementCardSelect = (type: ElementPresetType) => {
    if (layerUIForKind(type)?.insert?.panel) setElementPanelKind(type);
    else handleSelectElement(type);
  };

  const handleCloseElementPanel = () => {
    setElementPanelKind(null);
    onClosePanel();
  };

  // After all hooks: rendering the shared-layer picker instead must not skip a hook call.
  if (sharedLayerPickLayoutId) {
    return (
      <div className={SHARED_LAYER_PANEL_POSITION}>
        <CreateSharedLayerPanel
          layoutId={sharedLayerPickLayoutId}
          onClose={onExitSharedLayerPick}
          onCreate={(layerIds) => onCreateSharedLayers(layerIds, sharedLayerPickLayoutId)}
        />
      </div>
    );
  }

  return (
    <>
      {activePanel === 'text' ? (
        <div className={PANEL_POSITION}>
          <TextPresetPanel
            onClose={handleCloseTextPreset}
            onAddText={addPlainText}
            onAddSpecialText={addSpecialText}
            onAddWaveText={addWavePresetText}
          />
        </div>
      ) : null}
      {activePanel === 'image' ? (
        <div className={PANEL_POSITION}>
          <ImagePresetPanel
            onClose={onClosePanel}
            onAddPreset={addPresetAtCenter}
            onImagePointerDown={onImagePointerDown}
          />
        </div>
      ) : null}
      {activePanel === 'vector' ? (
        <div className={PANEL_POSITION}>
          <VectorPresetPanel
            onClose={onClosePanel}
            onAddVector={addVectorAtCenter}
            onVectorPointerDown={onVectorPointerDown}
          />
        </div>
      ) : null}
      {activePanel === 'color' ? (
        <div className={PANEL_POSITION}>
          <ColorChooserPanel onClose={onClosePanel} />
        </div>
      ) : null}
      {activePanel === 'element' ? (
        <div className={PANEL_POSITION}>
          {ElementInsertPanel && elementPanelKind ? (
            <ElementInsertPanel
              onAdd={(template) =>
                // Only a template id is forwarded (QR's onPress hands over a press event).
                typeof template === 'string'
                  ? handleSelectElement(elementPanelKind, template)
                  : handleSelectElement(elementPanelKind)
              }
              onClose={handleCloseElementPanel}
            />
          ) : (
            <ElementPresetPanel onClose={onClosePanel} onSelectElement={handleElementCardSelect} />
          )}
        </div>
      ) : null}
      {activePanel === 'object' ? (
        <div className={PANEL_POSITION}>
          <ArtworkObjectPanel
            onClose={onClosePanel}
            onManageObjects={onManageObjects}
            onSelectObject={onSelectObject}
            onObjectPointerDown={onObjectPointerDown}
          />
        </div>
      ) : null}
      {activePanel === 'layer' ? (
        <div className={PANEL_POSITION}>
          <LayerPresetPanel onClose={onClosePanel} />
        </div>
      ) : null}
    </>
  );
}

// The editor view re-renders on every layer edit; this part does not depend on the layers.
export default memo(ArtworkLeftToolPanels);
