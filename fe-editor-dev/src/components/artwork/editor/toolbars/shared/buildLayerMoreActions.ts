import type { ObjectMoreMenuActions } from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';

type ReorderPosition = 'front' | 'forward' | 'backward' | 'back';

type BuildLayerMoreActionsParams = {
  onCopy: () => void;
  onPaste: () => void;
  canPaste: boolean;
  onDuplicate: () => void;
  onAddToMask?: () => void;
  onDelete: () => void;
  reorderLayer: (layoutId: string, layerId: string, position: ReorderPosition) => void;
  toggleLayerHidden?: (layoutId: string, layerId: string) => void;
  toggleLayerLocked?: (layoutId: string, layerId: string) => void;
  isHidden?: boolean;
  isLocked?: boolean;
  activeLayoutId: string;
  primarySelectedLayerId: string | null;
};

export function buildLayerMoreActions({
  onCopy,
  onPaste,
  canPaste,
  onDuplicate,
  onAddToMask,
  onDelete,
  reorderLayer,
  toggleLayerHidden,
  toggleLayerLocked,
  isHidden,
  isLocked,
  activeLayoutId,
  primarySelectedLayerId,
}: BuildLayerMoreActionsParams): ObjectMoreMenuActions {
  const lid = primarySelectedLayerId;
  return {
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    onAddToMask,
    onDelete,
    onBringToFront: lid ? () => reorderLayer(activeLayoutId, lid, 'front') : undefined,
    onBringForward: lid ? () => reorderLayer(activeLayoutId, lid, 'forward') : undefined,
    onSendBackward: lid ? () => reorderLayer(activeLayoutId, lid, 'backward') : undefined,
    onSendToBack: lid ? () => reorderLayer(activeLayoutId, lid, 'back') : undefined,
    onToggleHidden:
      lid && toggleLayerHidden ? () => toggleLayerHidden(activeLayoutId, lid) : undefined,
    onToggleLocked:
      lid && toggleLayerLocked ? () => toggleLayerLocked(activeLayoutId, lid) : undefined,
    isHidden,
    isLocked,
  };
}
