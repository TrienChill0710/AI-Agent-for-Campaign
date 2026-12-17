'use client';

import type Konva from 'konva';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { Rect } from 'react-konva';

type ArtworkLayerShimmerProps = {
  width: number;
  height: number;
};

// Toàn bộ gradient trượt đều sang phải (tốc độ không đổi), 1 vòng = SWEEP_MS.
const SWEEP_MS = 3000;
const SHIMMER_BASE = '#D4D4D8';
const SHIMMER_HIGHLIGHT = '#F4F4F5';

export default function ArtworkLayerShimmer({
  width,
  height,
}: ArtworkLayerShimmerProps): React.ReactElement {
  const gradientRef = useRef<Konva.Rect | null>(null);
  // Giữ mốc thời gian qua các lần re-render (con trỏ không phải reset khi parent re-render).
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const node = gradientRef.current;
    if (!node) return;
    let rafId: number;
    let lastOffset = -1;
    if (startTimeRef.current === null) startTimeRef.current = performance.now();
    const startTime = startTimeRef.current;

    const animate = (now: number) => {
      const progress = ((now - startTime) % SWEEP_MS) / SWEEP_MS;
      // Làm tròn 0.5px: tránh nhảy sub-pixel (nguyên nhân giật), vẫn đủ mượt.
      const offset = Math.round(progress * width * 2) / 2;
      if (offset !== lastOffset) {
        lastOffset = offset;
        node.fillLinearGradientStartPoint({ x: offset, y: height });
        node.fillLinearGradientEndPoint({ x: offset + width, y: 0 });
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [width, height]);

  return (
    <Rect
      ref={gradientRef}
      width={width}
      height={height}
      fillLinearGradientStartPoint={{ x: 0, y: height }}
      fillLinearGradientEndPoint={{ x: width, y: 0 }}
      fillLinearGradientColorStops={[0, SHIMMER_BASE, 0.5, SHIMMER_HIGHLIGHT, 1, SHIMMER_BASE]}
    />
  );
}
