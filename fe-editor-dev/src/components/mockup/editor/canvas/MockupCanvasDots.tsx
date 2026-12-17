'use client';

import type React from 'react';
import { useLayoutEffect, useState } from 'react';
import CanvasDots from '@/components/editor/CanvasDots';
import { ARTWORK_ZOOM_BASE_100 } from '@/constants/artworkEditor.constants';
import { resolveCanvasDotStep } from '@/lib/artwork/canvasDotGrid';
import { useMockupEditorStore } from '@/stores/mockup';

export default function MockupCanvasDots({
  className,
}: {
  className?: string;
}): React.ReactElement {
  const zoomLevel = useMockupEditorStore((s) => s.zoomLevel);
  const stageRef = useMockupEditorStore((s) => s.stageRef);
  const [center, setCenter] = useState<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const container = stageRef?.current?.container();
    if (!container) return;
    const measure = () => {
      const rect = container.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      setCenter((prev) => (prev && prev.x === x && prev.y === y ? prev : { x, y }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, [stageRef]);

  const step = resolveCanvasDotStep((zoomLevel / 100) * ARTWORK_ZOOM_BASE_100);
  return (
    <CanvasDots
      className={className}
      style={{
        backgroundSize: `${step}px ${step}px`,
        backgroundPosition: center
          ? `${center.x - step / 2}px ${center.y - step / 2}px`
          : undefined,
      }}
    />
  );
}
