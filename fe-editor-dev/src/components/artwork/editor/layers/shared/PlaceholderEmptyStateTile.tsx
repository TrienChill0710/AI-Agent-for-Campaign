'use client';

import type Konva from 'konva';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Image as KonvaImage } from 'react-konva';
import { refreshKonvaAncestorCache } from '@/components/artwork/editor/layers/shared/refreshKonvaAncestorCache';
import { getCachedImage, loadImage } from '@/lib/artwork/imageCache';
import {
  getPlaceholderTile,
  loadPlaceholderTile,
  type PlaceholderTileKind,
} from '@/lib/artwork/placeholderTile';

const PLACEHOLDER_CHECKER_SRC = '/images/image-layer/placeholder-checker.png';

export default function PlaceholderEmptyStateTile({
  kind,
  width,
  height,
}: {
  kind: PlaceholderTileKind;
  width: number;
  height: number;
}): React.ReactElement {
  const backgroundRef = useRef<Konva.Image | null>(null);
  const [checker, setChecker] = useState<HTMLImageElement | undefined>(() =>
    getCachedImage(PLACEHOLDER_CHECKER_SRC),
  );
  const [tile, setTile] = useState<HTMLCanvasElement | undefined>(() => getPlaceholderTile(kind));

  useEffect(() => {
    let cancelled = false;
    loadImage(PLACEHOLDER_CHECKER_SRC)
      .then((image) => {
        if (!cancelled) setChecker(image);
      })
      .catch(() => {});
    loadPlaceholderTile(kind)
      .then((canvas) => {
        if (!cancelled) setTile(canvas);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [kind]);

  useEffect(() => {
    if (checker || tile) refreshKonvaAncestorCache(backgroundRef.current);
  }, [checker, tile]);

  const tileSize = Math.min(width, height);
  const cover = checker
    ? Math.max(width / checker.naturalWidth, height / checker.naturalHeight)
    : 1;
  const cropWidth = width / cover;
  const cropHeight = height / cover;

  return (
    <>
      <KonvaImage
        ref={backgroundRef}
        image={checker}
        width={width}
        height={height}
        crop={
          checker
            ? {
                x: (checker.naturalWidth - cropWidth) / 2,
                y: (checker.naturalHeight - cropHeight) / 2,
                width: cropWidth,
                height: cropHeight,
              }
            : undefined
        }
      />
      {tile ? (
        <KonvaImage
          image={tile}
          x={(width - tileSize) / 2}
          y={(height - tileSize) / 2}
          width={tileSize}
          height={tileSize}
          listening={false}
        />
      ) : null}
    </>
  );
}
