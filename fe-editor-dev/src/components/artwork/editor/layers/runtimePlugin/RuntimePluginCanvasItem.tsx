'use client';

import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { memo, useCallback, useEffect, useState } from 'react';
import { Image as KonvaImage, Rect, Text } from 'react-konva';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { useBakedContentBitmap } from '@/hooks/artwork/editor/useBakedContentBitmap';
import { useRuntimeLayerContent } from './useRuntimeLayerContent';

const MIN_SIZE = 20;

const ERROR_FILL = 'rgba(255, 77, 79, 0.08)';
const ERROR_STROKE = '#ff4d4f';
const ERROR_TEXT = '#cf1322';

/**
 * The canvas item of every runtime plugin kind: the layer baked as the render server bakes
 * it (the plugin's `bake` call in the Web Worker), painted once into a bitmap and drawn as
 * a Konva image. Dragging, rotating and selecting go through the shared frame. While the
 * layer is resized the bitmap is stretched; the bake runs again once the new size is stored
 * (on release), or when the props change. A bake that fails, runs out of time or draws a
 * node core refuses shows an error box instead of an empty frame.
 */
export default memo(
  function RuntimePluginCanvasItem({
    layoutId,
    layer,
    isSelected,
    isMultiSelected = false,
    ancestorRotation = 0,
    onSelect,
    onDragStart,
    onDragEndSelect,
    onDragStateChange,
    onLayerDragMove,
    onSnapDragMove,
    onContextMenu,
    zoom,
  }: CanvasItemProps<ArtworkRuntimePluginLayer>) {
    const result = useRuntimeLayerContent(layer);

    // The last good bake stays on screen while the next one runs.
    const content = result?.status === 'ready' ? result.content : null;
    const [shown, setShown] = useState(content);
    useEffect(() => {
      if (content || result?.status === 'failed' || result?.status === 'omitted') {
        setShown(content);
      } else if (result?.status === 'empty') {
        setShown(null);
      }
    }, [content, result]);

    const bitmap = useBakedContentBitmap(shown, layer.width, zoom);
    const error =
      result?.status === 'failed' || result?.status === 'omitted'
        ? result.status === 'omitted'
          ? result.reason
          : "This layer can't be displayed."
        : null;

    const renderContent = useCallback(
      (bounds: { width: number; height: number }) => (
        <>
          <Rect width={bounds.width} height={bounds.height} fill='rgba(0,0,0,0)' />
          {bitmap && !error && (
            <KonvaImage
              image={bitmap}
              width={bounds.width}
              height={bounds.height}
              listening={false}
              perfectDrawEnabled={false}
            />
          )}
          {error && (
            <>
              <Rect
                width={bounds.width}
                height={bounds.height}
                fill={ERROR_FILL}
                stroke={ERROR_STROKE}
                strokeWidth={1}
                strokeScaleEnabled={false}
                dash={[6, 4]}
                listening={false}
              />
              <Text
                text={error}
                width={bounds.width}
                height={bounds.height}
                padding={8}
                align='center'
                verticalAlign='middle'
                fontSize={Math.max(10, Math.min(16, bounds.height / 6))}
                fill={ERROR_TEXT}
                listening={false}
              />
            </>
          )}
        </>
      ),
      [bitmap, error],
    );

    return (
      <ArtworkLayerFrame
        layoutId={layoutId}
        layer={layer}
        rasterContent
        isSelected={isSelected}
        isMultiSelected={isMultiSelected}
        ancestorRotation={ancestorRotation}
        minSize={MIN_SIZE}
        onSelect={onSelect}
        onDragStart={onDragStart}
        onDragEndSelect={onDragEndSelect}
        onDragStateChange={onDragStateChange}
        onLayerDragMove={onLayerDragMove}
        onSnapDragMove={onSnapDragMove}
        onContextMenu={onContextMenu}
        zoom={zoom}
      >
        {renderContent}
      </ArtworkLayerFrame>
    );
  },
  createLayerPropsComparator(['plugin', 'props']),
);
