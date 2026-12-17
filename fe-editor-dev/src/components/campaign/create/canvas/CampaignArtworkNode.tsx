'use client';

import type Konva from 'konva';
import { useEffect, useRef } from 'react';
import { Group, Image as KonvaImage } from 'react-konva';
import type { CampaignArtworkBitmap } from '@/hooks/campaign/useCampaignArtworkEffect';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';

interface CampaignArtworkNodeProps {
  mode: 'plain' | 'warp' | 'perspective';
  image: HTMLImageElement | undefined;
  bitmap: CampaignArtworkBitmap | null;
  transform: CampaignArtworkTransform;
}

export default function CampaignArtworkNode({
  mode,
  image,
  bitmap,
  transform,
}: CampaignArtworkNodeProps) {
  const bitmapRef = useRef<Konva.Image>(null);

  useEffect(() => {
    const node = bitmapRef.current;
    if (!node || !bitmap) return;

    node.image(bitmap.canvas);
    node.x(bitmap.x);
    node.y(bitmap.y);
    node.width(bitmap.width);
    node.height(bitmap.height);
    node.getLayer()?.batchDraw();
  }, [bitmap]);

  if (mode !== 'plain') {
    if (!bitmap) return null;
    return (
      <KonvaImage
        ref={bitmapRef}
        image={bitmap.canvas}
        x={bitmap.x}
        y={bitmap.y}
        width={bitmap.width}
        height={bitmap.height}
        listening={false}
      />
    );
  }

  if (!image) return null;

  const flipX = transform.scaleX < 0;
  const flipY = transform.scaleY < 0;

  return (
    <Group x={transform.x} y={transform.y} rotation={transform.rotation} listening={false}>
      <KonvaImage
        image={image}
        x={flipX ? transform.width : 0}
        y={flipY ? transform.height : 0}
        width={transform.width}
        height={transform.height}
        scaleX={flipX ? -1 : 1}
        scaleY={flipY ? -1 : 1}
        listening={false}
      />
    </Group>
  );
}
