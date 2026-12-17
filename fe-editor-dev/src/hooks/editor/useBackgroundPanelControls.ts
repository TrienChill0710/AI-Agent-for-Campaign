'use client';

import { useMemo } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';

export function useBackgroundPanelControls() {
  const color = useMockupEditorStore((s) => s.backgroundTransform.color);
  const opacity = useMockupEditorStore((s) => s.backgroundTransform.opacity);
  const width = useMockupEditorStore((s) => s.backgroundTransform.width);
  const height = useMockupEditorStore((s) => s.backgroundTransform.height);

  return useMemo(
    () => ({
      color,
      opacity,
      width,
      height,
      onSolidColorChange: (next: { hex: string; alpha?: number }) =>
        useMockupEditorStore.setState((state) => {
          const current = state.backgroundTransform;
          const nextOpacity = next.alpha ?? current.opacity;
          if (
            current.mode === 'solid' &&
            current.opacity === nextOpacity &&
            current.color.toLowerCase() === next.hex.toLowerCase()
          ) {
            return state;
          }
          return {
            backgroundTransform: {
              ...current,
              color: next.hex,
              opacity: nextOpacity,
              mode: 'solid',
            },
          };
        }),
    }),
    [color, opacity, width, height],
  );
}
