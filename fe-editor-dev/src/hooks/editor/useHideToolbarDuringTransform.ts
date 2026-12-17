import { useEffect, useRef, type RefObject } from 'react';
import type Konva from 'konva';

interface UseHideToolbarDuringTransformParams {
  stageRef: RefObject<Konva.Stage | null>;
  toolbarRef?: RefObject<HTMLDivElement | null>;
  nodeId: string | null;
  layoutKey?: string;
}

export function useHideToolbarDuringTransform({
  stageRef,
  toolbarRef,
  nodeId,
  layoutKey = '',
}: UseHideToolbarDuringTransformParams) {
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    void layoutKey;
    const stage = stageRef.current;
    const node = stage && nodeId ? stage.findOne(`#${nodeId}`) : null;
    if (!node) return;

    const cancelPending = () => {
      if (frameRef.current == null) return;
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };

    const setVisibility = (value: string) => {
      const el = toolbarRef?.current;
      if (el) el.style.visibility = value;
    };

    const hide = () => {
      cancelPending();
      setVisibility('hidden');
    };

    const show = () => {
      if (frameRef.current != null) return;
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        setVisibility('');
      });
    };

    const ns = `toolbarTransformVisibility_${nodeId}`;
    node.on(`transformstart.${ns}`, hide);
    node.on(`transformend.${ns}`, show);
    node.on(`dragstart.${ns}`, hide);
    node.on(`dragend.${ns}`, show);

    return () => {
      node.off(`.${ns}`);
      cancelPending();
      setVisibility('');
    };
  }, [layoutKey, nodeId, stageRef, toolbarRef]);
}
