/**
 * Drop shadow of the warp handles (distort / wave / wrap knots and Bezier diamonds).
 * Only the fill casts it. When the stroke of a filled, stroked shape casts a shadow too,
 * Konva draws the shape through a buffer canvas the size of the stage and blurs all of it:
 * once per handle on every knot-drag frame, which dropped a third of the frames (distort,
 * 60 Hz pointer). The stroke's own shadow barely shows past the fill's.
 */
export const WARP_HANDLE_SHADOW = {
  shadowColor: 'rgba(0,0,0,0.2)',
  shadowForStrokeEnabled: false,
} as const;
