import { useEffect } from 'react';

import { isEditableTarget, isRangeInputTarget } from '@/utils/artworkEditor.util';
import {
  confirmTransform,
  findTransformingText,
} from '@/hooks/artwork/editor/warpText/archTransform';

interface UseArtworkKeyboardShortcutsArgs {
  activeLayoutId: string;
  selectedLayoutIds: string[];
  selectedLayerId?: string | null;
  selectedLayerIds?: string[];
  /** True when a layer clipboard entry exists — paste routes to layer-level paste. */
  hasLayerClipboard?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: (ids: string[]) => void;
  onDuplicateLayer?: () => void;
  onDelete: (ids: string[]) => void;
  onDeleteLayer?: () => void;
  onCopy?: (ids: string[]) => void;
  onCopyLayer?: () => void;
  onPaste?: () => void;
  onPasteLayer?: () => void;
  onPasteFiles?: (files: File[]) => void;
  onToggleHidden?: (ids: string[]) => void;
  onToggleLocked?: (ids: string[]) => void;
  onToggleLayerLocked?: (layerId: string) => void;
  onActivateTextTool?: () => void;
  onSelectTool?: (tool: 'select' | 'hand') => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onZoomTo100?: () => void;
  onZoomToFit?: () => void;
  onZoomToSelection?: () => void;
  onSelectAll?: () => void;
  onMoveSelectedLayers?: (dx: number, dy: number) => void;
  onGroup?: () => void;
  onUngroup?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onFlipHorizontal?: () => void;
  onFlipVertical?: () => void;
  onEscape?: () => boolean;
  isPersonalizeMode?: boolean;
}

const PERSONALIZE_BLOCKED_META_KEYS = new Set(['a', 'd', 'x', 'v', 'g', 'z', '1', '2']);
const PERSONALIZE_BLOCKED_META_ALT_KEYS = new Set(['h', 'l']);
const PERSONALIZE_BLOCKED_META_SHIFT_KEYS = new Set(['l', 'g', 'z']);
const PERSONALIZE_BLOCKED_SHIFT_KEYS = new Set(['h', 'v']);
const PERSONALIZE_BLOCKED_ORDER_KEYS = new Set(['[', ']', '{', '}']);

const isMacPlatform = () => navigator.platform.toLowerCase().includes('mac');

const isInsideDialog = (target: EventTarget | null) =>
  target instanceof Element && target.closest('[role="dialog"]') !== null;

const isUndoShortcut = (event: KeyboardEvent) =>
  (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z';

const isTypingTarget = (event: KeyboardEvent) =>
  isEditableTarget(event.target) &&
  !(isUndoShortcut(event) && isRangeInputTarget(event.target) && !isInsideDialog(event.target));

function isBlockedInPersonalizeMode(event: KeyboardEvent): boolean {
  const isMeta = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();
  if (event.key === 'Delete' || event.key === 'Backspace') return true;
  if (event.key.startsWith('Arrow')) return true;
  if (PERSONALIZE_BLOCKED_ORDER_KEYS.has(event.key)) return true;
  if (isMeta && event.altKey) return PERSONALIZE_BLOCKED_META_ALT_KEYS.has(key);
  if (isMeta && event.shiftKey) return PERSONALIZE_BLOCKED_META_SHIFT_KEYS.has(key);
  if (isMeta) return PERSONALIZE_BLOCKED_META_KEYS.has(key) || event.code === 'Digit2';
  if (event.shiftKey) return PERSONALIZE_BLOCKED_SHIFT_KEYS.has(key);
  return !event.altKey && key === 't';
}

export function useArtworkKeyboardShortcuts({
  activeLayoutId,
  selectedLayoutIds,
  selectedLayerId,
  selectedLayerIds,
  hasLayerClipboard,
  onUndo,
  onRedo,
  onDuplicate,
  onDuplicateLayer,
  onDelete,
  onDeleteLayer,
  onCopy,
  onCopyLayer,
  onPaste,
  onPasteLayer,
  onPasteFiles,
  onToggleHidden,
  onToggleLocked,
  onToggleLayerLocked,
  onActivateTextTool,
  onSelectTool,
  onZoomIn,
  onZoomOut,
  onZoomTo100,
  onZoomToFit,
  onZoomToSelection,
  onSelectAll,
  onMoveSelectedLayers,
  onGroup,
  onUngroup,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onFlipHorizontal,
  onFlipVertical,
  onEscape,
  isPersonalizeMode = false,
}: UseArtworkKeyboardShortcutsArgs): void {
  useEffect(() => {
    const pasteFromEditorClipboard = () => {
      if (hasLayerClipboard && onPasteLayer) {
        onPasteLayer();
        return;
      }
      onPaste?.();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event)) return;

      if (isPersonalizeMode && isBlockedInPersonalizeMode(event)) {
        event.preventDefault();
        return;
      }

      const isMeta = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      const transforming = findTransformingText();
      if (transforming) {
        if (event.key === 'Enter') {
          event.preventDefault();
          confirmTransform(transforming);
          return;
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault();
          return;
        }
      }

      if (event.key === 'Escape' && onEscape) {
        if (onEscape()) event.preventDefault();
        return;
      }

      if (!isMeta && !event.altKey && key === 't' && onActivateTextTool) {
        event.preventDefault();
        onActivateTextTool();
        return;
      }

      if (!isMeta && !event.altKey && !event.shiftKey && key === 'h' && onSelectTool) {
        event.preventDefault();
        onSelectTool('hand');
        return;
      }

      if (!isMeta && !event.altKey && !event.shiftKey && key === 'v' && onSelectTool) {
        event.preventDefault();
        onSelectTool('select');
        return;
      }

      if (isMeta && key === 'd') {
        event.preventDefault();
        if (selectedLayerId && onDuplicateLayer) {
          onDuplicateLayer();
          return;
        }
        const idsToDuplicate =
          selectedLayoutIds.length > 0 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
        if (idsToDuplicate.length === 0) return;
        onDuplicate(idsToDuplicate);
        return;
      }

      if (isMeta && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) onRedo();
        else onUndo();
        return;
      }

      if (isMeta && key === 'y') {
        event.preventDefault();
        onRedo();
        return;
      }

      if (isMeta && key === 'c') {
        event.preventDefault();
        if (selectedLayerId && onCopyLayer) {
          onCopyLayer();
          return;
        }
        const idsToCopy =
          selectedLayoutIds.length > 0 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
        if (idsToCopy.length === 0) return;
        onCopy?.(idsToCopy);
        return;
      }

      if (isMeta && key === 'x') {
        event.preventDefault();
        if (selectedLayerId && onCopyLayer && onDeleteLayer) {
          onCopyLayer();
          onDeleteLayer();
          return;
        }
        const idsToCut =
          selectedLayoutIds.length > 0 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
        if (idsToCut.length === 0) return;
        onCopy?.(idsToCut);
        onDelete(idsToCut);
        return;
      }

      if (isMeta && key === 'v') {
        if (event.metaKey || !isMacPlatform()) return;
        event.preventDefault();
        pasteFromEditorClipboard();
        return;
      }

      if (isMeta && (key === '=' || key === '+')) {
        event.preventDefault();
        onZoomIn?.();
        return;
      }

      if (isMeta && key === '-') {
        event.preventDefault();
        onZoomOut?.();
        return;
      }

      if (isMeta && key === '0') {
        event.preventDefault();
        onZoomTo100?.();
        return;
      }

      if (isMeta && key === '1') {
        event.preventDefault();
        onZoomToFit?.();
        return;
      }

      if ((isMeta && key === '2') || (isMeta && event.code === 'Digit2')) {
        event.preventDefault();
        onZoomToSelection?.();
        return;
      }

      if (isMeta && key === 'a') {
        event.preventDefault();
        onSelectAll?.();
        return;
      }

      if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight'
      ) {
        if ((selectedLayerId || selectedLayoutIds.length > 0) && !isMeta && !event.altKey) {
          event.preventDefault();
          const step = event.shiftKey ? 10 : 1;
          let dx = 0;
          let dy = 0;
          switch (event.key) {
            case 'ArrowUp':
              dy = -step;
              break;
            case 'ArrowDown':
              dy = step;
              break;
            case 'ArrowLeft':
              dx = -step;
              break;
            case 'ArrowRight':
              dx = step;
              break;
          }
          onMoveSelectedLayers?.(dx, dy);
          return;
        }
      }

      if (isMeta && event.altKey && key === 'h') {
        event.preventDefault();
        const idsToToggle =
          selectedLayoutIds.length > 0 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
        if (idsToToggle.length === 0) return;
        onToggleHidden?.(idsToToggle);
        return;
      }

      if (isMeta && event.altKey && key === 'l') {
        event.preventDefault();
        if (selectedLayerIds && selectedLayerIds.length > 0 && onToggleLayerLocked) {
          for (const id of selectedLayerIds) onToggleLayerLocked(id);
          return;
        }
        if (selectedLayerId && onToggleLayerLocked) {
          onToggleLayerLocked(selectedLayerId);
          return;
        }
        const idsToToggle =
          selectedLayoutIds.length > 0 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
        if (idsToToggle.length === 0) return;
        onToggleLocked?.(idsToToggle);
        return;
      }

      if (isMeta && event.shiftKey && key === 'l') {
        event.preventDefault();
        if (selectedLayerIds && selectedLayerIds.length > 0 && onToggleLayerLocked) {
          for (const id of selectedLayerIds) onToggleLayerLocked(id);
          return;
        }
        if (selectedLayerId && onToggleLayerLocked) {
          onToggleLayerLocked(selectedLayerId);
          return;
        }
        const idsToToggle =
          selectedLayoutIds.length > 0 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
        if (idsToToggle.length === 0) return;
        onToggleLocked?.(idsToToggle);
        return;
      }

      if (isMeta && key === 'g' && !event.shiftKey) {
        event.preventDefault();
        (onGroup as any)?.();
        return;
      }

      if (isMeta && key === 'g' && event.shiftKey) {
        event.preventDefault();
        (onUngroup as any)?.();
        return;
      }

      if (isMeta && (event.key === ']' || event.key === '}') && !event.shiftKey) {
        event.preventDefault();
        (onBringForward as any)?.();
        return;
      }

      if (isMeta && (event.key === '[' || event.key === '{') && !event.shiftKey) {
        event.preventDefault();
        (onSendBackward as any)?.();
        return;
      }

      if (!isMeta && !event.altKey && !event.shiftKey && key === ']') {
        event.preventDefault();
        (onBringToFront as any)?.();
        return;
      }

      if (!isMeta && !event.altKey && !event.shiftKey && key === '[') {
        event.preventDefault();
        (onSendToBack as any)?.();
        return;
      }

      if (!isMeta && event.shiftKey && key === 'h') {
        event.preventDefault();
        (onFlipHorizontal as any)?.();
        return;
      }

      if (!isMeta && event.shiftKey && key === 'v') {
        event.preventDefault();
        (onFlipVertical as any)?.();
        return;
      }

      if (event.key !== 'Delete' && event.key !== 'Backspace') return;

      if (selectedLayerId && onDeleteLayer) {
        event.preventDefault();
        onDeleteLayer();
        return;
      }

      if (selectedLayoutIds.length === 0) return;

      const deletableIds =
        selectedLayoutIds.length > 1 ? selectedLayoutIds : activeLayoutId ? [activeLayoutId] : [];
      if (deletableIds.length === 0) return;

      event.preventDefault();
      onDelete(deletableIds);
    };

    const onClipboardPaste = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length > 0 && isInsideDialog(event.target)) return;
      event.preventDefault();
      if (isPersonalizeMode) return;
      if (files.length > 0 && onPasteFiles) {
        onPasteFiles(files);
        return;
      }
      pasteFromEditorClipboard();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onClipboardPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onClipboardPaste);
    };
  }, [
    activeLayoutId,
    onDelete,
    onDeleteLayer,
    onDuplicate,
    onDuplicateLayer,
    onRedo,
    onUndo,
    onCopy,
    onCopyLayer,
    onPaste,
    onPasteLayer,
    onPasteFiles,
    onToggleHidden,
    onToggleLocked,
    onToggleLayerLocked,
    onActivateTextTool,
    onSelectTool,
    onZoomIn,
    onZoomOut,
    onZoomTo100,
    onZoomToFit,
    onZoomToSelection,
    onSelectAll,
    onMoveSelectedLayers,
    onGroup,
    onUngroup,
    onBringForward,
    onSendBackward,
    onBringToFront,
    onSendToBack,
    onFlipHorizontal,
    onFlipVertical,
    onEscape,
    selectedLayoutIds,
    selectedLayerId,
    selectedLayerIds,
    hasLayerClipboard,
    isPersonalizeMode,
  ]);
}
