import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { DEFAULT_CANVAS_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import type { MockupScene } from '@makeit-pod/core/mockup/model/scene';
import { imageSizeOf, loadImage } from '@/lib/artwork/imageCache';
import { useMockupEditorStore, useMockupWorkspaceStore } from '@/stores/mockup';

/**
 * The mockup the editor shows now, as a scene: canvas, background, product photo (with its
 * catalog id and pixel size) and the active mockup's print areas, read as `usePrintAreas` does.
 */
export async function mockupSceneFromStore(canvasSize = DEFAULT_CANVAS_SIZE): Promise<MockupScene> {
  const editor = useMockupEditorStore.getState();
  const { selectedMockups, activeMockupId } = useMockupWorkspaceStore.getState();
  const active = selectedMockups.find((mockup) => mockup.id === activeMockupId);
  const src = editor.replacedMockupImage || active?.preview || null;
  const natural = src ? imageSizeOf(await loadImage(src).catch(() => undefined)) : null;
  return {
    size: { width: canvasSize, height: canvasSize },
    background: editor.backgroundTransform,
    image:
      src && natural
        ? {
            src,
            productImageId: active?.productImageId,
            naturalWidth: natural.width,
            naturalHeight: natural.height,
            transform: editor.mockupImageTransform,
          }
        : null,
    printAreas: editor.allPrintAreas[activeMockupId ?? DEFAULT_MOCKUP_KEY] ?? [],
  };
}
