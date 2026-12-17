/**
 * Contextual hints the design calls out for the preview (spec §6).
 *
 * Rendered as a dark pill over the bottom of the preview frame, inside a live
 * region so the text reaches assistive tech too (Figma `336:66781`).
 */

/** Which hint the preview is showing. */
export enum PreviewHint {
  CLICK_PERSONALIZE = 'clickPersonalize',
  CLICK_TO_ZOOM = 'clickToZoom',
  STICKY_ON = 'stickyOn',
}

export const PREVIEW_HINTS: Record<PreviewHint, string> = {
  /* Curly quotes are verbatim from Figma, not ASCII `"`. */
  [PreviewHint.CLICK_PERSONALIZE]: 'Click “Personalize” to preview',
  [PreviewHint.CLICK_TO_ZOOM]: 'Click the image to preview 2× zoom',
  [PreviewHint.STICKY_ON]:
    'Sticky preview is on. The product preview stays visible while options scroll.',
};
