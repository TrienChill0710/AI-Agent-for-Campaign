'use client';

import { useMemo } from 'react';
import { Image as KonvaImage } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import { toAlphaMask } from '@/lib/editor/alphaMask';

export { toAlphaMask };

interface MaskOverlayProps {
  src: string;
  width: number;
  height: number;
  /** Callback ref nhận Konva node — dùng để track overlay mà không cần tree walk. */
  nodeRef?: (node: Konva.Image | null) => void;
}

/**
 * Renders a mask image with `destination-in` compositing.
 * Must be a direct sibling of the artwork KonvaImage inside a clipped Group
 * so `destination-in` clips the artwork to the mask's alpha channel.
 *
 * Opaque images (no alpha) are auto-converted: brightness → alpha.
 */
export const MaskOverlay = ({ src, width, height, nodeRef }: MaskOverlayProps) => {
  const [rawImage] = useImage(src, 'anonymous');
  const maskImage = useMemo(() => {
    if (!rawImage) return null;
    return toAlphaMask(rawImage) ?? rawImage;
  }, [rawImage]);

  if (!maskImage) return null;
  return (
    <KonvaImage
      ref={nodeRef}
      name='maskOverlay'
      image={maskImage}
      x={0}
      y={0}
      width={width}
      height={height}
      globalCompositeOperation='destination-in'
      listening={false}
    />
  );
};
