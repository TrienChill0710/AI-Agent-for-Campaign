'use client';

import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Rect } from 'react-konva';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { BakedContentShape } from '@/components/artwork/editor/layers/shared/BakedContentShape';
import type { ArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { placeBakedCrosswordBoard } from '@makeit-pod/core/artwork/layers/crossword/board';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';
import {
  crosswordContentCache,
  crosswordContentKey,
  crosswordCustomPatternUrl,
  loadCrosswordContent,
} from '@/lib/artwork/crossword/render';
import { useArtworkPatternAssets } from '@/hooks/artwork/editor/useArtworkPatternAssets';

const MIN_CROSSWORD_SIZE = 40;

type ArtworkCrosswordCanvasItemProps = CanvasItemProps<ArtworkCrosswordLayer>;

const ArtworkCrosswordCanvasItem = memo(function ArtworkCrosswordCanvasItem({
  layoutId,
  layer,
  isSelected,
  isMultiSelected = false,
  ancestorRotation = 0,
  onSelect,
  onDragStart,
  onDragStateChange,
  onLayerDragMove,
  onSnapDragMove,
  zoom,
  onContextMenu,
}: ArtworkCrosswordCanvasItemProps) {
  const bakeRequestRef = useRef(0);
  // Layers saved before the pattern image kept its asset id find it in the artwork's
  // pattern list by URL (the editor clears patterns that are not in it on load).
  const { patterns } = useArtworkPatternAssets();
  const patternUrl = crosswordCustomPatternUrl(layer);
  const patternAssetId = patternUrl
    ? (patterns.find((pattern) => pattern.url === patternUrl)?.id ?? null)
    : null;
  // The board depends on the crossword settings only: the painter draws it at any zoom,
  // the frame places, rotates and fades it, and a resize moves and scales it.
  const contentCacheKey = useMemo(
    () => crosswordContentKey(layer.crossword, patternAssetId),
    [layer.crossword, patternAssetId],
  );
  const layerRef = useRef(layer);
  layerRef.current = layer;

  const [content, setContent] = useState<BakedLayerContent | null>(() =>
    crosswordContentCache.peek(contentCacheKey),
  );

  useEffect(() => {
    let isActive = true;
    const requestId = ++bakeRequestRef.current;

    const cached = crosswordContentCache.peek(contentCacheKey);
    if (cached) {
      setContent(cached);
      return;
    }

    async function bake() {
      try {
        const { content: baked } = await loadCrosswordContent(layerRef.current, patternAssetId);
        if (!isActive || bakeRequestRef.current !== requestId) return;
        setContent(baked);
      } catch {
        // Keep the last content; the next change bakes again.
      }
    }

    const isFirstBake = requestId === 1;
    const debounce = isFirstBake ? null : setTimeout(bake, 120);
    if (isFirstBake) void bake();
    return () => {
      isActive = false;
      if (debounce !== null) clearTimeout(debounce);
    };
  }, [contentCacheKey, patternAssetId]);

  const renderContent = useCallback(
    (bounds: { width: number; height: number }) => {
      const placed = content ? placeBakedCrosswordBoard(content.placed.spec.board, bounds) : null;
      return (
        <>
          <Rect width={bounds.width} height={bounds.height} fill='rgba(0,0,0,0)' />
          {content && placed && <BakedContentShape content={content} {...placed} />}
        </>
      );
    },
    [content],
  );

  return (
    <ArtworkLayerFrame
      layoutId={layoutId}
      layer={layer}
      isSelected={isSelected}
      isMultiSelected={isMultiSelected}
      ancestorRotation={ancestorRotation}
      minSize={MIN_CROSSWORD_SIZE}
      onSelect={onSelect}
      onDragStart={onDragStart}
      onDragStateChange={onDragStateChange}
      onLayerDragMove={onLayerDragMove}
      onSnapDragMove={onSnapDragMove}
      zoom={zoom}
      onContextMenu={onContextMenu}
    >
      {renderContent}
    </ArtworkLayerFrame>
  );
});

ArtworkCrosswordCanvasItem.displayName = 'ArtworkCrosswordCanvasItem';

export default ArtworkCrosswordCanvasItem;
