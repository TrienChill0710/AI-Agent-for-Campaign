'use client';

import type Konva from 'konva';
import type React from 'react';
import { useEffect, useId, useRef } from 'react';
import { Group } from 'react-konva';
import { registerLayerShimmer } from '@/components/artwork/editor/layers/shared/layerShimmerRegistry';

export default function LayerShimmerAnchor({
  width,
  height,
}: {
  width: number;
  height: number;
}): React.ReactElement {
  const key = useId();
  const groupRef = useRef<Konva.Group | null>(null);

  useEffect(() => {
    const node = groupRef.current;
    if (!node) return;
    return registerLayerShimmer({ key, node, width, height });
  }, [key, width, height]);

  return <Group ref={groupRef} listening={false} />;
}
