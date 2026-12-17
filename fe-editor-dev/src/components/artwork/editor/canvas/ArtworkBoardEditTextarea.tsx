'use client';

import type React from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { PA_HANDLE_BRAND, PA_TRANSFORM_BORDER_WIDTH } from '@/lib/editor/printAreaHandleStyles';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';
import { distortMaxHeight } from '@/lib/artwork/warpText/distort/distortTextarea';
import type { useArtworkTextEditing } from '@/hooks/artwork/editor/useArtworkTextEditing';
import {
  autosizePlainText,
  findEditingTextLayer,
  fitArchEditWidth,
  getTextEditStyle,
  isArchWarp,
} from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';

type ArtworkBoardEditTextareaProps = {
  board: ArtworkLayoutItem;
  editing: ReturnType<typeof useArtworkTextEditing>;
};

/**
 * The inline `<textarea>` overlay shown while a text layer is being typed into. All of its
 * state and handlers come from `useArtworkTextEditing`; this component is pure render.
 */
export default function ArtworkBoardEditTextarea({
  board,
  editing,
}: ArtworkBoardEditTextareaProps) {
  const {
    textareaRef,
    editingTextLayerId,
    distortEditSize,
    scaleTextMetrics,
    meshEditFrameShift,
    handleEditEnd,
    handleTextareaChange,
    setEditingTextLayerId,
    setDistortEditSize,
  } = editing;
  const zoom = useArtworkEditorStore((s) => s.camera.zoom);

  const layer = findEditingTextLayer(board, editingTextLayerId);
  if (!layer) return null;
  const editModel = editModelOf(layer.warp.type);
  const isMeshWarpEdit = editModel === 'box';
  const endsOnEscape = isArchWarp(layer);
  const isArch = endsOnEscape && isMeshWarpEdit;
  const archStyle = isArch
    ? ({
        boxShadow: `0 0 0 ${PA_TRANSFORM_BORDER_WIDTH / Math.max(zoom, 0.0001)}px ${PA_HANDLE_BRAND}`,
        '--arch-edit-color': layer.fill.color,
      } as React.CSSProperties)
    : undefined;
  return (
    <textarea
      key={`edit-${layer.id}`}
      ref={textareaRef}
      defaultValue={layer.content.text}
      spellCheck={false}
      data-panel
      wrap='soft'
      onBlur={handleEditEnd}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          if (endsOnEscape || textareaRef.current?.value.trim() === '') {
            handleEditEnd();
          } else {
            setEditingTextLayerId(null);
          }
        }
      }}
      onChange={handleTextareaChange(layer)}
      onInput={isArch ? (e) => fitArchEditWidth(e.currentTarget, layer) : undefined}
      onFocus={(e) => {
        if (isArch) fitArchEditWidth(e.currentTarget, layer);
        else if (isMeshWarpEdit) {
          const el = e.currentTarget;
          el.style.height = 'auto';
          const maxH = Math.max(layer.font.size, board.height - layer.yCoordinate);
          const clampedH = Math.min(el.scrollHeight, maxH);
          el.style.height = `${clampedH}px`;
          setDistortEditSize({ width: layer.width, height: clampedH });
        } else if (layer.warp.type === 'none') {
          autosizePlainText(e.currentTarget, layer);
        }
      }}
      className={`absolute outline-none resize-none overflow-hidden bg-transparent z-10 box-content pointer-events-auto${
        editModel === 'plain' ? ' artwork-text-edit-vector' : ''
      }${isArch ? ' selection:bg-(--color-blue-50) selection:text-(--arch-edit-color)' : ''}`}
      style={{
        ...getTextEditStyle(
          layer,
          isMeshWarpEdit ? meshEditFrameShift : { x: 0, y: 0 },
          isMeshWarpEdit ? distortEditSize : null,
          { width: board.width, height: board.height },
          isMeshWarpEdit ? distortMaxHeight(layer, board.height) : undefined,
          scaleTextMetrics,
        ),
        ...archStyle,
      }}
    />
  );
}
