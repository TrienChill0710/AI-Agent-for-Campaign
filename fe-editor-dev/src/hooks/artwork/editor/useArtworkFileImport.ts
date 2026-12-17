'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type React from 'react';
import toast from '@/components/system/Toast/Toast';
import { useArtworkVectorAssets } from '@/hooks/artwork/editor/useArtworkVectorAssets';
import { useBlobUrlLifecycle } from '@/hooks/artwork/editor/useBlobUrlLifecycle';
import { findBoardAtClientPoint } from '@/hooks/artwork/editor/useCanvasDragPlacement';
import { useStableCallback } from '@/hooks/useStableCallback';
import { IMAGE_TEST_ASSET_CONFIG } from '@/lib/artwork/assets/imageTestAssetConfig';
import { prepareTestAssetFile, uploadTestAssetToLayer } from '@/lib/artwork/assets/testAsset';
import { createVectorTestAssetConfig } from '@/lib/artwork/assets/vectorTestAssetConfig';
import { insertImageLayer, PLACEHOLDER_CANVAS_SRC } from '@/lib/artwork/imageInsertion';
import {
  classifyImportFile,
  type ImportFileKind,
  UNSUPPORTED_IMPORT_FILE_MESSAGE,
} from '@/lib/artwork/fileImportValidation';
import { insertVectorLayer } from '@/lib/artwork/vectorInsertion';
import { focusBoardIntoView } from '@/stores/artwork/boardFocus';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isEditableTarget } from '@/utils/artworkEditor.util';
import type { InsertionSize } from '@makeit-pod/core/artwork/insertion/insertionSizing';
import { isArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

const CANVAS_SURFACE_ATTRIBUTE = 'data-artwork-canvas-surface';
export const CANVAS_SURFACE_PROPS = { [CANVAS_SURFACE_ATTRIBUTE]: '' };

const FILES_DRAG_TYPE = 'Files';

type ImportTarget = { boardId: string; placement: 'board-center' | 'insert-anchor' };

const isFilesDrag = (event: DragEvent) =>
  Boolean(event.dataTransfer?.types.includes(FILES_DRAG_TYPE));

const isFileInput = (target: EventTarget | null) =>
  target instanceof HTMLInputElement && target.type === 'file';

function isCanvasSurfaceTarget(viewport: HTMLElement, target: EventTarget | null): boolean {
  if (!(target instanceof Element) || isEditableTarget(target)) return false;
  return target === viewport || target.closest(`[${CANVAS_SURFACE_ATTRIBUTE}]`) !== null;
}

const isMediaLayer = (layer: { type?: string }) =>
  isArtworkImageLayer(layer) || isArtworkVectorLayer(layer);

function hoverBoard(board: ArtworkLayoutItem | null): void {
  const hoveredId = board ? String(board.id) : null;
  const store = useArtworkEditorStore.getState();
  if (store.hoveredLayerId !== hoveredId) store.setHoveredLayerId(hoveredId);
}

const findStoreBoard = (boardId: string) =>
  useArtworkEditorStore
    .getState()
    .layoutItems.find((item) => item.id === boardId && !item.isCanvas) ?? null;

type UseArtworkFileImportParams = {
  viewportRef: React.RefObject<HTMLElement | null>;
  boardLayoutItems: ArtworkLayoutItem[];
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
  viewportSize: InsertionSize;
  isDisabled: boolean;
};

export function useArtworkFileImport({
  viewportRef,
  boardLayoutItems,
  resolveInsertTargetBoard,
  viewportSize,
  isDisabled,
}: UseArtworkFileImportParams) {
  const { createObjectUrl, revokeObjectUrl } = useBlobUrlLifecycle();
  const { uploadVector, deleteVector } = useArtworkVectorAssets();
  const vectorConfig = useMemo(
    () => createVectorTestAssetConfig({ uploadVector, deleteVector }),
    [uploadVector, deleteVector],
  );

  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const isMountedRef = useRef(true);

  const insertPlaceholder = useStableCallback(
    (
      kind: ImportFileKind,
      board: ArtworkLayoutItem,
      target: ImportTarget,
      insertedCount: number,
    ): Promise<string | null> => {
      const anchor =
        target.placement === 'board-center'
          ? {
              camera: useArtworkEditorStore.getState().camera,
              dropPoint: { x: board.width / 2, y: board.height / 2 },
              visibleRect: null,
              existingCount: insertedCount,
            }
          : {
              ...focusBoardIntoView(viewportSize, board),
              dropPoint: null,
              existingCount: (board.layers ?? []).filter(isMediaLayer).length,
            };
      const insertion = { board, viewport: viewportSize, ...anchor };
      return kind === 'image'
        ? insertImageLayer({
            ...insertion,
            src: PLACEHOLDER_CANVAS_SRC,
            kind: 'placeholder',
            name: 'Image placeholder',
          })
        : insertVectorLayer({ ...insertion, kind: 'placeholder', name: 'Vector placeholder' });
    },
  );

  const importFile = useStableCallback(
    async (picked: File, target: ImportTarget, insertedCount: number): Promise<boolean> => {
      const kind = classifyImportFile(picked);
      if (!kind) {
        toast.danger(UNSUPPORTED_IMPORT_FILE_MESSAGE);
        return false;
      }
      const placeholder = kind === 'image' ? IMAGE_TEST_ASSET_CONFIG : vectorConfig;
      const blobUrls = { createObjectUrl, revokeObjectUrl };
      const prepared = await prepareTestAssetFile(placeholder, picked, blobUrls);
      if (!prepared) return false;

      const board = isMountedRef.current ? findStoreBoard(target.boardId) : null;
      let layerId: string | null = null;
      try {
        if (board) layerId = await insertPlaceholder(kind, board, target, insertedCount);
      } finally {
        if (!layerId) revokeObjectUrl(prepared.objectUrl);
      }
      if (!board || !layerId) return false;

      const inserted = { layoutId: board.id, layerId };
      uploadTestAssetToLayer(placeholder, inserted, prepared, blobUrls)
        .then((outcome) => {
          if (outcome === 'failed') {
            useArtworkEditorStore.getState().discardLayer(inserted.layoutId, inserted.layerId);
          }
        })
        .catch((error) => console.warn('File import upload failed:', error));
      return true;
    },
  );

  const importFiles = useCallback(
    (files: File[], target: ImportTarget) => {
      queueRef.current = queueRef.current.then(async () => {
        let insertedCount = 0;
        for (const file of files) {
          if (!isMountedRef.current) return;
          try {
            if (await importFile(file, target, insertedCount)) insertedCount += 1;
          } catch (error) {
            console.warn('File import failed:', error);
          }
        }
      });
    },
    [importFile],
  );

  const pasteFiles = useStableCallback((files: File[]) => {
    if (isDisabled) return;
    const { activeLayoutId } = useArtworkEditorStore.getState();
    const board =
      boardLayoutItems.find((item) => item.id === activeLayoutId) ?? resolveInsertTargetBoard();
    if (!board) return;
    importFiles(files, { boardId: board.id, placement: 'insert-anchor' });
  });

  const resolveDropBoard = useStableCallback((event: DragEvent): ArtworkLayoutItem | null => {
    const viewport = viewportRef.current;
    if (isDisabled || !viewport || !isCanvasSurfaceTarget(viewport, event.target)) return null;
    return (
      findBoardAtClientPoint(
        boardLayoutItems,
        event.clientX,
        event.clientY,
        viewport.getBoundingClientRect(),
      )?.board ?? null
    );
  });

  useEffect(() => {
    isMountedRef.current = true;

    const onDragOver = (event: DragEvent) => {
      if (!isFilesDrag(event)) return;
      if (event.defaultPrevented || isFileInput(event.target)) {
        hoverBoard(null);
        return;
      }
      event.preventDefault();
      const board = resolveDropBoard(event);
      if (event.dataTransfer) event.dataTransfer.dropEffect = board ? 'copy' : 'none';
      hoverBoard(board);
    };

    const onDragLeave = (event: DragEvent) => {
      if (isFilesDrag(event) && event.relatedTarget === null) hoverBoard(null);
    };

    const onDrop = (event: DragEvent) => {
      if (!isFilesDrag(event)) return;
      hoverBoard(null);
      if (event.defaultPrevented || isFileInput(event.target)) return;
      event.preventDefault();
      const board = resolveDropBoard(event);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (!board || files.length === 0) return;
      importFiles(files, { boardId: board.id, placement: 'board-center' });
    };

    window.addEventListener('dragenter', onDragOver);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('dragenter', onDragOver);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [importFiles, resolveDropBoard]);

  return { pasteFiles };
}
