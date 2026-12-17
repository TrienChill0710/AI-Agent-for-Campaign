'use client';

import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react';
import { animateCameraTo } from '@/lib/artwork/animateCamera';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore, type ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

type UseAddNewLayoutOptions = {
  viewportRef: RefObject<HTMLDivElement | null>;
  setCamera: Dispatch<SetStateAction<ArtworkLayoutCamera>>;
  animationDuration?: number;
};

const DEFAULT_ANIMATION_DURATION = 280;

export function useAddNewLayout({
  viewportRef,
  setCamera,
  animationDuration = DEFAULT_ANIMATION_DURATION,
}: UseAddNewLayoutOptions) {
  const activeLayoutId = useArtworkEditorStore((s) => s.activeLayoutId);
  const addLayout = useArtworkEditorStore((s) => s.addLayout);
  const cancelAnimationRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelAnimationRef.current?.(), []);

  const animateCamera = useCallback(
    (target: ArtworkLayoutCamera) => {
      cancelAnimationRef.current?.();
      cancelAnimationRef.current = animateCameraTo(
        useArtworkEditorStore.getState().camera,
        target,
        animationDuration,
        setCamera,
        () => {
          cancelAnimationRef.current = null;
        },
      );
    },
    [animationDuration, setCamera],
  );

  const focusLayout = useCallback(
    (layoutId: string) => {
      const layout = useArtworkEditorStore
        .getState()
        .layoutItems.find((item) => item.id === layoutId);
      if (!layout) return;

      requestAnimationFrame(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const { width, height } = viewport.getBoundingClientRect();
        const { zoom } = useArtworkEditorStore.getState().camera;

        animateCamera({
          x: width / 2 - (layout.xCoordinate + layout.width / 2) * zoom,
          y: height / 2 - (layout.yCoordinate + layout.height / 2) * zoom,
          zoom,
        });
      });
    },
    [animateCamera, viewportRef],
  );

  const focusLayouts = useCallback(
    (layoutIds: string[]) => {
      const ids = [...new Set(layoutIds)];
      if (ids.length === 0) return;

      const layouts = useArtworkEditorStore
        .getState()
        .layoutItems.filter((item) => ids.includes(item.id));
      if (layouts.length === 0) return;

      requestAnimationFrame(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const { width, height } = viewport.getBoundingClientRect();
        const { zoom } = useArtworkEditorStore.getState().camera;

        const minX = Math.min(...layouts.map((layout) => layout.xCoordinate));
        const maxX = Math.max(...layouts.map((layout) => layout.xCoordinate + layout.width));
        const minY = Math.min(...layouts.map((layout) => layout.yCoordinate));
        const maxY = Math.max(...layouts.map((layout) => layout.yCoordinate + layout.height));

        const centerX = minX + (maxX - minX) / 2;
        const centerY = minY + (maxY - minY) / 2;

        animateCamera({
          x: width / 2 - centerX * zoom,
          y: height / 2 - centerY * zoom,
          zoom,
        });
      });
    },
    [animateCamera, viewportRef],
  );

  const addNewLayout = useCallback(
    (sourceLayoutId: string | undefined = activeLayoutId, direction?: ArtworkLayoutDirection) => {
      const nextLayoutId = addLayout(sourceLayoutId, direction);
      // Falsy pass-through keeps the two failure modes distinguishable:
      // `''` = placement failure, `null` = layout cap (store already toasted).
      if (!nextLayoutId) return nextLayoutId;
      focusLayout(nextLayoutId);
      return nextLayoutId;
    },
    [activeLayoutId, addLayout, focusLayout],
  );

  return { addNewLayout, focusLayout, focusLayouts };
}
