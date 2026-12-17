'use client';

import { useCallback, useState } from 'react';

export type PresetPanelType =
  | 'text'
  | 'image'
  | 'vector'
  | 'element'
  | 'object'
  | 'layer'
  | 'color';

const TOOL_LABEL_TO_PANEL: Record<string, PresetPanelType> = {
  Text: 'text',
  Image: 'image',
  Vector: 'vector',
  More: 'element',
  Object: 'object',
  Layer: 'layer',
};

type Params = {
  cancelTextPlacement: () => void;
};

export function useArtworkPanelState({ cancelTextPlacement }: Params) {
  const [activePanel, setActivePanel] = useState<PresetPanelType | null>(null);

  const resolvePanelType = useCallback(
    (labelOrType: string | PresetPanelType): PresetPanelType =>
      labelOrType in TOOL_LABEL_TO_PANEL
        ? TOOL_LABEL_TO_PANEL[labelOrType]
        : (labelOrType as PresetPanelType),
    [],
  );

  const openPanel = useCallback(
    (labelOrType: string | PresetPanelType) => {
      cancelTextPlacement();
      setActivePanel(resolvePanelType(labelOrType));
    },
    [cancelTextPlacement, resolvePanelType],
  );

  const closePanel = useCallback(() => {
    setActivePanel(null);
  }, []);

  const togglePanel = useCallback(
    (labelOrType: string | PresetPanelType) => {
      cancelTextPlacement();
      const panelType = resolvePanelType(labelOrType);
      setActivePanel((prev) => (prev === panelType ? null : panelType));
    },
    [cancelTextPlacement, resolvePanelType],
  );

  return {
    activePanel,
    openPanel,
    closePanel,
    togglePanel,
  };
}
