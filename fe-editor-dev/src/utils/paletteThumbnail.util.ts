import type { SwatchGradient } from '@/interfaces/colorAsset.interface';
import { THUMBNAIL_SIZE, withAlpha } from '@/utils/thumbnail.util';

export interface PaletteThumbnailStripe {
  hex: string;
  opacity?: number;
  gradient?: SwatchGradient;
}

/** The design stops at five stripes, as PaletteStripes draws them. */
const MAX_STRIPES = 5;

/** Figma's 202 card measures, scaled to the 512 thumbnail. */
const SCALE = THUMBNAIL_SIZE / 202;
const PADDING = 12 * SCALE;
const GAP = 4 * SCALE;
const RADIUS = 8 * SCALE;
const GRADIENT_ANGLE = 135;
/** The card the stripes sit on, so the picture carries its own background. */
const CANVAS = '#FFFFFF';

const fill = (
  context: CanvasRenderingContext2D,
  stripe: PaletteThumbnailStripe,
  left: number,
  top: number,
  width: number,
  height: number,
) => {
  if (!stripe.gradient) return withAlpha(stripe.hex, stripe.opacity ?? 100);

  const radians = (GRADIENT_ANGLE * Math.PI) / 180;
  const gradient = context.createLinearGradient(
    left,
    top,
    left + Math.cos(radians) * width,
    top + Math.sin(radians) * height,
  );
  gradient.addColorStop(0, withAlpha(stripe.gradient.start.color, stripe.gradient.start.opacity));
  gradient.addColorStop(1, withAlpha(stripe.gradient.end.color, stripe.gradient.end.opacity));
  return gradient;
};

/**
 * Redraws a palette card as a picture: one full-height stripe per colour,
 * sharing the width, so the thumbnail matches what the grid shows.
 */
export async function paletteThumbnailFile(
  stripes: PaletteThumbnailStripe[],
  name: string,
): Promise<File> {
  const shown = stripes.slice(0, MAX_STRIPES);
  if (!shown.length) throw new Error('A palette thumbnail needs at least one colour');

  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_SIZE;
  canvas.height = THUMBNAIL_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not render the palette thumbnail');

  context.fillStyle = CANVAS;
  context.fillRect(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);

  const height = THUMBNAIL_SIZE - PADDING * 2;
  const width = (THUMBNAIL_SIZE - PADDING * 2 - GAP * (shown.length - 1)) / shown.length;

  shown.forEach((stripe, index) => {
    const left = PADDING + index * (width + GAP);
    context.fillStyle = fill(context, stripe, left, PADDING, width, height);
    context.beginPath();
    context.roundRect(left, PADDING, width, height, RADIUS);
    context.fill();
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not render the palette'))),
      'image/png',
    );
  });

  return new File([blob], `${name}.png`, { type: 'image/png' });
}
