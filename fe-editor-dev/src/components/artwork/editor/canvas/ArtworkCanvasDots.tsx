'use client';

import type React from 'react';
import CanvasDots from '@/components/editor/CanvasDots';
import { resolveCanvasDotStep } from '@/lib/artwork/canvasDotGrid';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export default function ArtworkCanvasDots(): React.ReactElement {
  const camera = useArtworkEditorStore((s) => s.camera);
  const step = resolveCanvasDotStep(camera.zoom);
  return (
    <CanvasDots
      style={{
        backgroundSize: `${step}px ${step}px`,
        backgroundPosition: `${camera.x}px ${camera.y}px`,
      }}
    />
  );
}
