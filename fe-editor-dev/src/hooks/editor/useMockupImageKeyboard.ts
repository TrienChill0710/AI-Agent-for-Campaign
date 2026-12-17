import { useEffect, useCallback } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import { MOCKUP_IMAGE_NODE_ID } from '@/components/mockup/editor/nodes/MockupImageNode';

const ARROW_STEP = 1;
const SHIFT_ARROW_STEP = 10;

export const useMockupImageKeyboard = () => {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const state = useMockupEditorStore.getState();
    const isMockupSelected = state.selectedNodeId === MOCKUP_IMAGE_NODE_ID;

    if (!isMockupSelected) return;

    const arrowKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (!arrowKeys.includes(e.key)) return;

    e.preventDefault();

    const step = e.shiftKey ? SHIFT_ARROW_STEP : ARROW_STEP;
    const t = state.mockupImageTransform;
    let { x, y } = t;

    switch (e.key) {
      case 'ArrowUp':
        y -= step;
        break;
      case 'ArrowDown':
        y += step;
        break;
      case 'ArrowLeft':
        x -= step;
        break;
      case 'ArrowRight':
        x += step;
        break;
    }

    useMockupEditorStore.setState({
      mockupImageTransform: { ...t, x, y },
    });
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};
