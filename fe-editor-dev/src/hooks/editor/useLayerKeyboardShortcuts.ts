import { useEffect } from 'react';
import { EditMode } from '@/enums/global.enum';
import { useMockupEditorStore } from '@/stores/mockup';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { clearEditorSelection } from '@/lib/editor/clearEditorSelection';

export const useLayerKeyboardShortcuts = (printAreas: PrintAreaData[]) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in an input
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const meta = e.metaKey || e.ctrlKey;

      if (meta && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        useMockupEditorStore.setState({
          selectedPrintAreaIds: printAreas.map((pa) => pa.id),
          selectedLayerType: 'print-area',
          ...(useMockupEditorStore.getState().rightPanelMode === EditMode.BACKGROUND
            ? { rightPanelMode: EditMode.PROPERTIES }
            : {}),
        });
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        clearEditorSelection();
      }

      // Layer ordering shortcuts — only when a print area is selected
      if (meta) {
        const selectedId = useMockupEditorStore.getState().selectedPrintAreaId;
        if (!selectedId) return;

        // Use e.code to avoid Mac Option key remapping e.key to special chars
        // ⌘⌥] — Bring to Front
        if (e.altKey && e.code === 'BracketRight') {
          e.preventDefault();
          useMockupEditorStore.getState().bringToFront(selectedId);
          return;
        }
        // ⌘⌥[ — Send to Back
        if (e.altKey && e.code === 'BracketLeft') {
          e.preventDefault();
          useMockupEditorStore.getState().sendToBack(selectedId);
          return;
        }
        // ⌘] — Bring Forward
        if (!e.altKey && e.code === 'BracketRight') {
          e.preventDefault();
          useMockupEditorStore.getState().bringForward(selectedId);
          return;
        }
        // ⌘[ — Send Backward
        if (!e.altKey && e.code === 'BracketLeft') {
          e.preventDefault();
          useMockupEditorStore.getState().sendBackward(selectedId);
          return;
        }
        // ⌘⌥H — Toggle visibility
        if (e.altKey && e.code === 'KeyH') {
          e.preventDefault();
          useMockupEditorStore.getState().toggleVisibility(selectedId);
          return;
        }
        // ⌘⌥L — Toggle lock
        if (e.altKey && e.code === 'KeyL') {
          e.preventDefault();
          useMockupEditorStore.getState().toggleLock(selectedId);
          return;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [printAreas]);
};
