'use client';

import type React from 'react';
import { memo } from 'react';
import { layerUIForKind } from '@/components/artwork/editor/layers/layerUIOf';
import LayoutBackgroundPanel from '@/components/artwork/editor/panels/layout/LayoutBackgroundPanel';
import MultiSelectionPropertyPanel from '@/components/artwork/editor/panels/multi';
import MaskPropertyPanel from '@/components/artwork/editor/panels/mask';
import { selectActivePropertyPanel, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import PersonalizeConnector from '@/components/artwork/editor/panels/personalize/PersonalizeConnector';
import { useArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { useSharedLayerPickLayoutId } from '@/hooks/artwork/editor/useSharedLayerPickMode';

function ArtworkRightPropertyPanels(): React.ReactElement | null {
  const activePanel = useArtworkEditorStore(selectActivePropertyPanel);
  const personalizeMode = useArtworkPersonalizeMode();
  const isSharedLayerPick = useSharedLayerPickLayoutId() !== null;
  // A layer kind's panel comes from its layer UI (plugin and runtime plugin kinds included).
  const KindPanel =
    activePanel && activePanel !== 'mask' && activePanel !== 'multi'
      ? layerUIForKind(activePanel)?.PropertyPanel
      : undefined;

  // The buyer preview comes from the layer UI of the kind in Personalize mode.
  const personalizeUI = personalizeMode
    ? layerUIForKind(personalizeMode.layerKind)?.personalize
    : undefined;
  const Connector = personalizeUI?.Connector ?? PersonalizeConnector;

  if (isSharedLayerPick) return null;

  return (
    <>
      {KindPanel ? <KindPanel /> : null}
      {activePanel === 'mask' ? <MaskPropertyPanel /> : null}
      {activePanel === 'multi' ? <MultiSelectionPropertyPanel /> : null}
      <LayoutBackgroundPanel />

      {personalizeMode && personalizeUI && (
        <>
          <personalizeUI.BuyerPreview mode={personalizeMode} />
          <Connector layerId={personalizeMode.layerId} />
        </>
      )}
    </>
  );
}

export default memo(ArtworkRightPropertyPanels);
