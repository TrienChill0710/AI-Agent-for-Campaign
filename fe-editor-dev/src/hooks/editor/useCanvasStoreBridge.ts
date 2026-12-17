import { useEffect, type RefObject } from 'react';
import type Konva from 'konva';
import { useMockupEditorStore } from '@/stores/mockup';

interface UseCanvasStoreBridgeParams {
  width: number;
  height: number;
  stageRef: RefObject<Konva.Stage | null>;
}

export function useCanvasStoreBridge({ width, height, stageRef }: UseCanvasStoreBridgeParams) {
  useEffect(() => {
    useMockupEditorStore.setState({ stageRef });
    return () => {
      useMockupEditorStore.setState({ stageRef: null });
    };
  }, [stageRef]);

  useEffect(() => {
    useMockupEditorStore.setState((s) =>
      s.backgroundTransform.width === width && s.backgroundTransform.height === height
        ? s
        : { backgroundTransform: { ...s.backgroundTransform, width, height } },
    );
  }, [width, height]);
}
