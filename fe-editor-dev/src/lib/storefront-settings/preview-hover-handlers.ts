/**
 * Pointer + focus handlers that report "this control is hovered" to the
 * preview highlight.
 *
 * Pointer *enter/leave* rather than over/out: they do not re-fire as the
 * pointer crosses child elements, so the preview ring stays steady instead of
 * flickering. Focus mirrors them so keyboard users get the same cue.
 */
export function previewHoverHandlers(onHoverChange?: (isHovered: boolean) => void) {
  return {
    onPointerEnter: () => onHoverChange?.(true),
    onPointerLeave: () => onHoverChange?.(false),
    onFocus: () => onHoverChange?.(true),
    onBlur: () => onHoverChange?.(false),
  };
}
