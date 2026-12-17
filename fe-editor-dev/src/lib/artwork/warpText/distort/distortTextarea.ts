import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

/** How tall the distort text textarea may grow: down to the board bottom, at least one line. */
export function distortMaxHeight(layer: ArtworkTextLayer, boardHeight: number): number {
  return Math.max(layer.font.size, boardHeight - layer.yCoordinate);
}

/** Grows the textarea with its content up to `distortMaxHeight`; returns the height set. */
export function fitDistortTextareaHeight(
  el: HTMLTextAreaElement,
  layer: ArtworkTextLayer,
  boardHeight: number,
): number {
  el.style.height = 'auto';
  const clamped = Math.min(el.scrollHeight, distortMaxHeight(layer, boardHeight));
  el.style.height = `${clamped}px`;
  return clamped;
}
