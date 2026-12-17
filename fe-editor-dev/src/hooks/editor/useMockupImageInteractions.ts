import { useCallback, useEffect, useRef } from 'react';
import type Konva from 'konva';
import { useMockupEditorStore } from '@/stores/mockup';
import { MOCKUP_IMAGE_NODE_ID } from '@/components/mockup/editor/nodes/MockupImageNode';

interface UseMockupImageInteractionsParams {
  width: number;
  height: number;
  selectedLayerType: string | null;
  scheduleLiveToolbarSync: (id: string, node: Konva.Node) => void;
}

// A stored negative x/y means "auto-center", so a resize that leaves the frame at
// -1e-15 instead of 0 must not be saved as negative.
const dropFloatNoise = (value: number) => (Math.abs(value) < 1e-6 ? 0 : value);

export function useMockupImageInteractions({
  width,
  height,
  selectedLayerType,
  scheduleLiveToolbarSync,
}: UseMockupImageInteractionsParams) {
  const alignmentAction = useMockupEditorStore((s) => s.alignmentAction);
  const lastMockupAlignTsRef = useRef(0);

  useEffect(() => {
    if (selectedLayerType !== 'mockup-image') return;
    if (!alignmentAction.type || alignmentAction.timestamp <= 0) return;
    if (alignmentAction.timestamp === lastMockupAlignTsRef.current) return;
    lastMockupAlignTsRef.current = alignmentAction.timestamp;

    const t = useMockupEditorStore.getState().mockupImageTransform;
    let x = t.x < 0 ? (width - t.width) / 2 : t.x;
    let y = t.y < 0 ? (height - t.height) / 2 : t.y;

    switch (alignmentAction.type) {
      case 'left':
        x = 0;
        break;
      case 'center-h':
        x = (width - t.width) / 2;
        break;
      case 'right':
        x = width - t.width;
        break;
      case 'top':
        y = 0;
        break;
      case 'center-v':
        y = (height - t.height) / 2;
        break;
      case 'bottom':
        y = height - t.height;
        break;
    }

    useMockupEditorStore.setState({
      mockupImageTransform: { ...t, x, y },
    });
  }, [alignmentAction, selectedLayerType, width, height]);

  const handleMockupImageDragEnd = useCallback((x: number, y: number) => {
    const t = useMockupEditorStore.getState().mockupImageTransform;
    useMockupEditorStore.setState({
      mockupImageTransform: { ...t, x: dropFloatNoise(x), y: dropFloatNoise(y) },
    });
  }, []);

  const handleMockupImageDragMove = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      scheduleLiveToolbarSync(MOCKUP_IMAGE_NODE_ID, e.target);
    },
    [scheduleLiveToolbarSync],
  );

  const handleMockupImageTransform = useCallback(
    (e: Konva.KonvaEventObject<Event>) => {
      scheduleLiveToolbarSync(MOCKUP_IMAGE_NODE_ID, e.target);
    },
    [scheduleLiveToolbarSync],
  );

  const handleMockupImageTransformEnd = useCallback(
    (attrs: { x: number; y: number; width: number; height: number; rotation: number }) => {
      useMockupEditorStore.setState((s) => ({
        mockupImageTransform: {
          ...s.mockupImageTransform,
          x: dropFloatNoise(attrs.x),
          y: dropFloatNoise(attrs.y),
          width: attrs.width,
          height: attrs.height,
          rotation: Math.round(attrs.rotation),
        },
      }));
    },
    [],
  );

  return {
    handleMockupImageDragMove,
    handleMockupImageTransform,
    handleMockupImageDragEnd,
    handleMockupImageTransformEnd,
  };
}
