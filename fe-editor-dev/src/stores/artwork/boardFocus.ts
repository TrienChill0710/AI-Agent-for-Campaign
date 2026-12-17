import {
  resolveBoardFocusCamera,
  resolveVisibleBoardRect,
  type InsertionBoardRect,
  type InsertionRect,
  type InsertionSize,
} from '@makeit-pod/core/artwork/insertion/insertionSizing';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export type BoardFocusContext = {
  camera: Pick<ArtworkLayoutCamera, 'x' | 'y' | 'zoom'>;
  visibleRect: InsertionRect | null;
};

/**
 * Ensures the given board is in view (focusing the camera when the board is
 * completely outside the viewport) and returns the effective camera plus the
 * board-local rect of the visible region — the two values insertion placement
 * needs, resolved together so they always describe the same camera.
 */
export function focusBoardIntoView(
  viewport: InsertionSize,
  board: InsertionBoardRect,
): BoardFocusContext {
  const store = useArtworkEditorStore.getState();
  const camera = resolveBoardFocusCamera({ camera: store.camera, viewport, board });
  if (camera !== store.camera) store.setCamera(camera);
  return {
    camera,
    visibleRect: resolveVisibleBoardRect({ camera, viewport, board }),
  };
}
