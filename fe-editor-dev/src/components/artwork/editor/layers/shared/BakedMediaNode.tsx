'use client';

import type Konva from 'konva';
import { useEffect, useRef } from 'react';
import { Group, Rect } from 'react-konva';
import { BakedContentShape } from '@/components/artwork/editor/layers/shared/BakedContentShape';
import LayerShimmerAnchor from '@/components/artwork/editor/layers/shared/LayerShimmerAnchor';
import { refreshKonvaAncestorCache } from '@/components/artwork/editor/layers/shared/refreshKonvaAncestorCache';
import type { BakedMediaStatus } from '@/components/artwork/editor/layers/shared/useBakedMediaContent';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

/**
 * An image or vector layer's baked content in its frame (`useBakedMediaContent`): the
 * content, or a shimmer until there is one. A clear rect keeps the whole box clickable,
 * since the painted content does not listen. The content arrives after the frame rendered,
 * so the frame's display cache still holds what was there before (a shimmer, the old
 * colour): once a load ends, ready or failed, that cache is baked again from an anchor that
 * stays mounted whatever is shown.
 */
export function BakedMediaNode({
  content,
  status,
  width,
  height,
}: {
  content: BakedLayerContent | null;
  status: BakedMediaStatus;
  width: number;
  height: number;
}) {
  const anchorRef = useRef<Konva.Group | null>(null);
  const loadingRef = useRef(status === 'loading');
  useEffect(() => {
    const loadEnded = loadingRef.current && status !== 'loading';
    loadingRef.current = status === 'loading';
    if (loadEnded) refreshKonvaAncestorCache(anchorRef.current);
  }, [status]);

  return (
    <>
      <Group ref={anchorRef} listening={false} />
      {content ? (
        <>
          <Rect width={width} height={height} fill='rgba(0,0,0,0)' />
          <BakedContentShape content={content} width={width} height={height} />
        </>
      ) : status === 'loading' ? (
        <LayerShimmerAnchor width={width} height={height} />
      ) : null}
    </>
  );
}
