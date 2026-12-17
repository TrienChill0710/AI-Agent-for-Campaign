'use client';

import { useEffect, useRef } from 'react';
import type { LayoutPreview } from '@/utils/artworkEditor.util';
import { getBoardTitleScreenGap } from '@/components/artwork/editor/canvas/ArtworkBoardTitle';
import { nonScaleFillStyle, nonScaleStyle } from '@/components/artwork/editor/chrome/canvasUtils';

function SnapshotCanvas({
  canvas,
  className,
}: {
  canvas: HTMLCanvasElement | null;
  className: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !canvas) return;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.replaceChildren(canvas);
    return () => container.replaceChildren();
  }, [canvas]);
  return <div ref={containerRef} className={className} />;
}

type ArtworkCanvasOverlaysProps = {
  /** Ghost of the layout that would be created on the hovered edge (null when none). */
  layoutPreview: LayoutPreview | null;
  zoom: number;
};

/**
 * The transient canvas overlays that live inside the camera-transformed world layer: the
 * add-layout preview ghost. The marquee selection box is rendered imperatively by the view to
 * avoid React re-renders during drag.
 */
export default function ArtworkCanvasOverlays({ layoutPreview, zoom }: ArtworkCanvasOverlaysProps) {
  return (
    <>
      {layoutPreview ? (
        <div
          className='pointer-events-none absolute'
          style={{
            left: layoutPreview.rect.xCoordinate,
            top: layoutPreview.rect.yCoordinate,
            width: layoutPreview.rect.width,
            height: layoutPreview.rect.height,
          }}
        >
          {layoutPreview.snapshot ? (
            <>
              <SnapshotCanvas
                canvas={layoutPreview.snapshot.background}
                className='absolute inset-0'
              />
              <SnapshotCanvas
                canvas={layoutPreview.snapshot.layers}
                className='absolute inset-0 opacity-40'
              />
            </>
          ) : null}
          <div
            className='absolute left-0 top-0 border-2 border-solid border-(--base-info-50)'
            style={nonScaleFillStyle(zoom)}
          />
          <p
            className='absolute left-0 m-0 whitespace-nowrap text-xs font-medium leading-4 text-(--content-others-disable)'
            style={{ top: -getBoardTitleScreenGap(zoom) / zoom, ...nonScaleStyle(zoom) }}
          >
            {layoutPreview.title}
          </p>
        </div>
      ) : null}
    </>
  );
}
