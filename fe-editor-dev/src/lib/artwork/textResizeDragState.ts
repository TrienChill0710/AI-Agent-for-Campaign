/**
 * Module-level flag coordinating a normal-text resize drag across components.
 *
 * `active` — set while a selection chrome handle is actively being dragged.
 * ArtworkTextRenderNode reads it to skip the expensive async FONT_ENGINE +
 * renderEffectLayers pipeline during drag, mirroring the fast-path pattern
 * used by distortDragState and circleDragState. Cleared on drag end so the
 * final full render still fires.
 */
export const textResizeDragState = { active: false };
