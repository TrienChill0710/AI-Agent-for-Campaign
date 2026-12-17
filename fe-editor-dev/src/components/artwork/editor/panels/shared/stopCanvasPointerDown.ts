/**
 * Pointer-down on a canvas overlay would otherwise reach the canvas and unmount the panel
 * mid-click; stop it at the section that owns the control.
 */
export const stopCanvasPointerDown = (event: { stopPropagation: () => void }) =>
  event.stopPropagation();
