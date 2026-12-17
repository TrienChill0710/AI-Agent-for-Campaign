'use client';

import type Konva from 'konva';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { Group } from 'react-konva';
import ArtworkLayerShimmer from '@/components/artwork/editor/layers/shared/ArtworkLayerShimmer';
import {
  useLayerShimmerSources,
  type LayerShimmerSource,
} from '@/components/artwork/editor/layers/shared/layerShimmerRegistry';

function TrackedLayerShimmer({ source }: { source: LayerShimmerSource }): React.ReactElement {
  const groupRef = useRef<Konva.Group | null>(null);

  useEffect(() => {
    let rafId: number;
    const follow = () => {
      const group = groupRef.current;
      const layer = source.node.getLayer();
      if (group && layer) {
        const { x, y, rotation, scaleX, scaleY, skewX, skewY } = source.node
          .getAbsoluteTransform(layer)
          .decompose();
        group.setAttrs({ x, y, rotation, scaleX, scaleY, skewX, skewY });
      }
      rafId = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(rafId);
  }, [source]);

  return (
    <Group ref={groupRef}>
      <ArtworkLayerShimmer width={source.width} height={source.height} />
    </Group>
  );
}

export default function UploadShimmerOverlay(): React.ReactElement | null {
  const sources = useLayerShimmerSources();
  if (sources.length === 0) return null;
  return (
    <>
      {sources.map((source) => (
        <TrackedLayerShimmer key={source.key} source={source} />
      ))}
    </>
  );
}
