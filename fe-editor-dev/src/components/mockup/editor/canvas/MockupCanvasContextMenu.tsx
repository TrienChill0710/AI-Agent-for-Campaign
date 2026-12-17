import { usePrintAreaToolbar } from '@/hooks/editor/usePrintAreaToolbar';
import { useSelectedLayerActions } from '@/hooks/editor/useSelectedLayerActions';
import { useMockupEditorStore, selectIsTransformMode } from '@/stores/mockup';
import { ContextMenu } from '../toolbar';

interface MockupCanvasContextMenuProps {
  position: { x: number; y: number } | null;
  onClose: () => void;
  isTopLayer: boolean;
  isBottomLayer: boolean;
  isVisible: boolean;
  isLocked: boolean;
}

export function MockupCanvasContextMenu({
  position,
  onClose,
  ...menuProps
}: MockupCanvasContextMenuProps) {
  if (!position) return null;

  return <OpenedMockupCanvasContextMenu position={position} onClose={onClose} {...menuProps} />;
}

function OpenedMockupCanvasContextMenu({
  position,
  onClose,
  ...menuProps
}: MockupCanvasContextMenuProps & { position: { x: number; y: number } }) {
  const selectedNodeId = useMockupEditorStore((s) => s.selectedNodeId);
  const clipboard = useMockupEditorStore((s) => s.clipboard);
  const propertiesClipboard = useMockupEditorStore((s) => s.propertiesClipboard);
  const isTransformMode = useMockupEditorStore(selectIsTransformMode);
  const {
    handleDelete,
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleCopyProperties,
    handlePasteProperties,
  } = usePrintAreaToolbar();
  const {
    handleBringToFront,
    handleBringForward,
    handleSendBackward,
    handleSendToBack,
    handleToggleVisibility,
    handleToggleLock,
  } = useSelectedLayerActions(selectedNodeId);

  return (
    <ContextMenu
      isOpen
      position={position}
      onClose={onClose}
      onCopy={handleCopy}
      onPaste={handlePaste}
      onCopyProperties={handleCopyProperties}
      onPasteProperties={handlePasteProperties}
      onDuplicate={handleDuplicate}
      onDelete={handleDelete}
      onBringToFront={handleBringToFront}
      onBringForward={handleBringForward}
      onSendBackward={handleSendBackward}
      onSendToBack={handleSendToBack}
      onToggleVisibility={handleToggleVisibility}
      onToggleLock={handleToggleLock}
      isClipboardEmpty={!clipboard}
      isPropertiesClipboardEmpty={!propertiesClipboard}
      isTransformMode={isTransformMode}
      {...menuProps}
    />
  );
}
