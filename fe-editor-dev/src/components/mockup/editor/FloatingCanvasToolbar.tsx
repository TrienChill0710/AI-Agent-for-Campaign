import type { CSSProperties, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { usePrintAreaToolbar } from '@/hooks/editor/usePrintAreaToolbar';
import { useSelectedLayerActions } from '@/hooks/editor/useSelectedLayerActions';
import { useMockupEditorStore } from '@/stores/mockup';
import { PrintAreaToolbar } from './PrintAreaToolbar';

interface FloatingCanvasToolbarProps {
  toolbarRef: RefObject<HTMLDivElement | null>;
  toolbarStyle?: CSSProperties | null;
  isSkewMode: boolean;
  isPerspectiveMode: boolean;
  isWarpMode: boolean;
}

export function FloatingCanvasToolbar({
  toolbarRef,
  toolbarStyle,
  isSkewMode,
  isPerspectiveMode,
  isWarpMode,
}: FloatingCanvasToolbarProps) {
  const selectedNodeId = useMockupEditorStore((s) => s.selectedNodeId);
  const selectedLayerType = useMockupEditorStore((s) => s.selectedLayerType);

  if (!selectedNodeId || !toolbarStyle || isSkewMode || isPerspectiveMode || isWarpMode)
    return null;

  if (selectedLayerType !== 'print-area') return <div ref={toolbarRef} style={toolbarStyle} />;

  return createPortal(
    <div
      ref={toolbarRef}
      style={toolbarStyle}
      data-preserve-selection
      onPointerDown={(e) => e.stopPropagation()}
    >
      <FloatingPrintAreaToolbar selectedNodeId={selectedNodeId} />
    </div>,
    document.body,
  );
}

interface FloatingPrintAreaToolbarProps {
  selectedNodeId: string;
}

function FloatingPrintAreaToolbar({ selectedNodeId }: FloatingPrintAreaToolbarProps) {
  const {
    handleDelete,
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleSkew,
    handlePerspective,
    handleWarp,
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
    <PrintAreaToolbar
      onDelete={handleDelete}
      onCopy={handleCopy}
      onPaste={handlePaste}
      onDuplicate={handleDuplicate}
      onSkew={handleSkew}
      onPerspective={handlePerspective}
      onWarp={handleWarp}
      onBringToFront={handleBringToFront}
      onBringForward={handleBringForward}
      onSendBackward={handleSendBackward}
      onSendToBack={handleSendToBack}
      onToggleVisibility={handleToggleVisibility}
      onToggleLock={handleToggleLock}
    />
  );
}
