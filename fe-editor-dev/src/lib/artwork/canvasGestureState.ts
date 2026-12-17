/**
 * Module-level flag marking an active canvas transform gesture (chrome move/resize/rotate)
 * that writes layer bounds to the store on every pointer tick.
 *
 * The artwork store's debounced auto-commit (artworkEditorStore.ts) must NOT run while such
 * a gesture is in flight: commitCanvas() → normalizeArtworkGroupFrames rebases nested-group
 * coordinates mid-gesture, invalidating the gesture's start snapshot — the next pointer move
 * then re-applies the accumulated delta on top of the already-shifted parent frame (layer
 * "jumps" by the drag distance). Gesture end handlers call commitCanvas() explicitly, so
 * skipping the debounced commit loses nothing.
 */
export const canvasGestureState: { active: boolean } = {
  active: false,
};
