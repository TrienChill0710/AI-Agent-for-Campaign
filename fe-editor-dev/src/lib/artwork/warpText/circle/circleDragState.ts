/**
 * Module-level flag coordinating a circle-warp drag across components.
 *
 * `active` — set while an endpoint dot OR a corner-resize handle is actively
 * being dragged. The render node skips the expensive effects pipeline (mask +
 * effect canvases) and renders via the synchronous fast-path (real cached
 * layout + cheap applyWarp). The integer font (getCircleWarpFontSize) keeps the
 * base-layout cache stable while the frame holds the same size, so the fast-path
 * draws the SAME geometry as the settle — no pop, no drift. Cleared on drag end
 * before the final commit so the full render still fires.
 *
 * `justDragged` — set after any circle handle drag ends so the board can
 * swallow the synthetic click that would otherwise reselect the layout and
 * clear text selection.
 */
export const circleDragState = {
  active: false,
  justDragged: false,
};
