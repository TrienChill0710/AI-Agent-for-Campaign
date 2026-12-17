import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from 'react-aria-components';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { AlignmentSection } from '@/components/editor/shared/AlignmentSection';
import { Link } from 'lucide-react';
import FlipHorizontalIcon from '@/assets/icons/flip-horizontal.svg';
import FlipVerticalIcon from '@/assets/icons/flip-vertical.svg';
import Rotate90 from '@/assets/icons/rotate-90.svg';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { useSelectedArtworkTextLayer } from '@/hooks/artwork/editor/useSelectedArtworkTextLayer';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { sumAncestorRotation } from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { artworkTextWarps, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { buildLayerAlignmentPatch } from '@makeit-pod/core/artwork/commands/selectionTransform';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { getCircleWarpResize } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleResize';
import { scaleDistortPointsByRatio } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import {
  clampHeightScale as clampWrapHeightScale,
  scaleWrapPayloadByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import { clampHeightScale } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { buildWrapPresetKnots } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import { setLayerAspectLock } from '@/lib/artwork/layerAspectLock';
import { useLayerAspectLock } from '@/hooks/artwork/editor/useLayerAspectLock';
import { isAutoHeightText } from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';

type ArtworkStore = ReturnType<typeof useArtworkEditorStore.getState>;

const TOP_LEFT = { x: 'left', y: 'top' } as const;

const isMeshWarp = (layer: ArtworkTextLayer): boolean =>
  layer.warp.type === 'distort' || layer.warp.type === 'wave' || layer.warp.type === 'wrap';

const isTransformDisabled = (layer: ArtworkTextLayer): boolean => {
  const warp = layer.warp;
  if (warp.type === 'distort' || warp.type === 'wave' || warp.type === 'wrap') {
    return warp.payload.mode === 'transform';
  }
  return false;
};

function applyTextBounds(
  store: ArtworkStore,
  layoutId: string,
  layer: ArtworkTextLayer,
  width: number,
  height: number,
): void {
  if (layer.warp.type === 'circle') {
    const { payload, fontSize } = getCircleWarpResize(
      layer.warp.payload,
      layer.font.size,
      width,
      height,
    );
    store.resizeTextLayer(layoutId, layer.id, {
      bounds: { width, height, rotation: layer.rotation },
      warp: { type: 'circle', payload },
      font: { size: fontSize },
    });
    return;
  }

  const scaleX = width / Math.max(1, layer.width);
  const scaleY = height / Math.max(1, layer.height);

  if (layer.warp.type === 'distort') {
    store.resizeTextLayer(layoutId, layer.id, {
      bounds: { width, height, rotation: layer.rotation },
      warp: {
        type: 'distort',
        payload: scaleDistortPointsByRatio(layer.warp.payload, scaleX, scaleY, TOP_LEFT),
      },
    });
    return;
  }

  if (layer.warp.type === 'wave') {
    // Wave resize is a uniform scale of the whole object (like Canva/Kittl).
    const scale = Math.abs(scaleX - 1) >= Math.abs(scaleY - 1) ? scaleX : scaleY;
    const lockedWidth = Math.max(1, Math.round(layer.width * scale));
    const lockedHeight = Math.max(1, Math.round(layer.height * scale));
    const newFontSize = Math.max(1, layer.font.size * scale);
    // Keep heightScale unchanged so the wave scales exactly with the font.
    const heightScale = clampHeightScale(layer.warp.payload.heightScale);
    store.resizeTextLayer(layoutId, layer.id, {
      bounds: { width: lockedWidth, height: lockedHeight, rotation: layer.rotation },
      font: { size: newFontSize },
      warp: { type: 'wave', payload: { ...layer.warp.payload, heightScale } },
    });
    return;
  }

  if (layer.warp.type === 'wrap') {
    const wrapPayload = layer.warp.payload;
    const heightScale = clampWrapHeightScale(
      clampWrapHeightScale(wrapPayload.heightScale) * scaleY,
    );
    const widthChanged = Math.abs(scaleX - 1) > 1e-6;
    let basePayload = wrapPayload;
    if (widthChanged) {
      basePayload =
        wrapPayload.customKnots || wrapPayload.uploadedShape
          ? scaleWrapPayloadByRatio(wrapPayload, scaleX, 1, TOP_LEFT)
          : {
              ...wrapPayload,
              customKnots: buildWrapPresetKnots(wrapPayload.preset, width, layer.font.size),
            };
    }
    store.resizeTextLayer(layoutId, layer.id, {
      bounds: { width, height, rotation: layer.rotation },
      warp: { type: 'wrap', payload: { ...basePayload, heightScale } },
    });
    return;
  }

  // Plain text and warp plugins: the box, and for a warp plugin its own plan.
  resizeTextLayerBox(store, layoutId, layer, { width, height, rotation: layer.rotation });
}

import { iconBtnClass, iconBtnActiveClass } from '@/components/artwork/editor/panels/shared/styles';
import { resizeTextLayerBox } from '@/lib/artwork/applyLayerBounds';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';

type TextSizeInputsProps = {
  layerId: string | undefined;
  isMeshWarp: boolean;
  width: number;
  height: number;
  onWidthChange: (value: number) => void;
  onHeightChange: (value: number) => void;
  widthDisabled: boolean;
  heightDisabled: boolean;
};

/**
 * W and H, showing a mesh warp's size live while one of its knots is dragged (the drag
 * writes the store only when it ends). A component of its own so the poll re-renders these
 * two inputs, not the whole section: re-rendering its alignment buttons and tooltips on
 * every tick hitched the knot drag (Profiler: ~1 dropped frame per tick).
 */
function TextSizeInputs({
  layerId,
  isMeshWarp,
  width,
  height,
  onWidthChange,
  onHeightChange,
  widthDisabled,
  heightDisabled,
}: TextSizeInputsProps): React.ReactElement {
  const [previewBounds, setPreviewBounds] = useState<{ width: number; height: number } | null>(
    null,
  );
  // Deps are the layer id + warp type (stable during a drag), NOT the layer object:
  // every store write during a warp resize produces a fresh object identity, which
  // would recreate the interval on every move and queue state churn for nothing.
  useEffect(() => {
    if (!isMeshWarp || !layerId) {
      setPreviewBounds(null);
      return;
    }
    let last: { width: number; height: number } | null = null;
    // 150ms poll + skip ticks whose ROUNDED W/H (the integerOnly inputs' display) did not
    // change — bounds move sub-pixel during a knot drag, so most ticks are no-ops.
    const interval = setInterval(() => {
      const bounds =
        distortDragState.previewBounds ??
        waveDragState.previewBounds ??
        wrapDragState.previewBounds;
      if (bounds === last) return;
      if (
        last &&
        bounds &&
        Math.round(last.width) === Math.round(bounds.width) &&
        Math.round(last.height) === Math.round(bounds.height)
      ) {
        return;
      }
      last = bounds;
      setPreviewBounds(bounds);
    }, 150);
    return () => clearInterval(interval);
  }, [isMeshWarp, layerId]);

  return (
    <>
      <LabeledNumberInput
        label='W'
        value={previewBounds?.width ?? width}
        onChange={onWidthChange}
        min={1}
        integerOnly
        tooltip='Width'
        disabled={widthDisabled}
      />
      <LabeledNumberInput
        label='H'
        value={previewBounds?.height ?? height}
        onChange={onHeightChange}
        min={1}
        integerOnly
        tooltip='Height'
        disabled={heightDisabled}
      />
    </>
  );
}

export default function TransformSection(): React.ReactElement {
  const { selectedTextLayer, selectedLayoutId } = useSelectedArtworkTextLayer();
  const { selectedLayoutId: transformLayoutId, selectedTransformLayer } =
    useSelectedArtworkTransformLayer(selectedLayoutId, selectedTextLayer);
  const { updateTextBounds } = useArtworkTextPropertyActions();
  const updateLayerTransform = useArtworkEditorStore((s) => s.updateLayerTransform);
  const ancestorRotation = useArtworkEditorStore((state) => {
    const id = selectedTextLayer?.id;
    if (!id) return 0;
    for (const item of state.layoutItems) {
      const selectableLayers = (item.layers ?? []).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, id);
      if (context) return sumAncestorRotation(context.ancestors);
    }
    return 0;
  });
  const textLayerId = selectedTextLayer?.id ? String(selectedTextLayer.id) : null;
  const lockedAspectRatio = useLayerAspectLock(textLayerId);
  const lockAspectRatio = lockedAspectRatio !== null;
  const aspectRatio = lockedAspectRatio ?? 1;

  const selectedTextLayerId = selectedTextLayer?.id;
  const isMeshWarpSelected = selectedTextLayer != null && isMeshWarp(selectedTextLayer);
  const isCircle = selectedTextLayer?.warp.type === 'circle';

  const handleAlign = useCallback(
    (type: AlignmentType) => {
      if (!selectedTextLayer || !selectedLayoutId) return;

      const state = useArtworkEditorStore.getState();
      const layout = state.layoutItems.find((item) => item.id === selectedLayoutId);
      if (!layout) return;

      const patch = buildLayerAlignmentPatch(
        artworkTextWarps,
        editorTextMeasurements,
        selectedTextLayer,
        layout,
        type,
      );
      state.moveLayer(
        selectedLayoutId,
        selectedTextLayer.id,
        Math.round(patch.xCoordinate ?? selectedTextLayer.xCoordinate),
        Math.round(patch.yCoordinate ?? selectedTextLayer.yCoordinate),
      );
      state.commitCanvas();
    },
    [selectedTextLayer, selectedLayoutId],
  );

  const handleWidthChange = useCallback(
    (value: number) => {
      if (!selectedTextLayer || !selectedLayoutId) return;
      if (value === selectedTextLayer.width) return;
      const store = useArtworkEditorStore.getState();
      const newHeight = isCircle
        ? value
        : lockAspectRatio
          ? Math.max(10, Math.round(value / aspectRatio))
          : selectedTextLayer.height;
      applyTextBounds(store, selectedLayoutId, selectedTextLayer, value, newHeight);
      store.commitCanvas();
    },
    [selectedTextLayer, selectedLayoutId, isCircle, lockAspectRatio, aspectRatio],
  );

  const handleHeightChange = useCallback(
    (value: number) => {
      if (!selectedTextLayer || !selectedLayoutId) return;
      if (value === selectedTextLayer.height) return;
      const store = useArtworkEditorStore.getState();
      const newWidth = isCircle
        ? value
        : lockAspectRatio
          ? Math.max(10, Math.round(value * aspectRatio))
          : selectedTextLayer.width;
      applyTextBounds(store, selectedLayoutId, selectedTextLayer, newWidth, value);
      store.commitCanvas();
    },
    [selectedTextLayer, selectedLayoutId, isCircle, lockAspectRatio, aspectRatio],
  );

  const handleFlip = useCallback(
    (patch: { flipX?: boolean; flipY?: boolean }) => {
      if (!selectedLayoutId || !selectedTextLayer) return;
      updateLayerTransform(selectedLayoutId, selectedTextLayer.id, patch);
    },
    [selectedLayoutId, selectedTextLayer, updateLayerTransform],
  );

  if (!selectedTextLayer) {
    return <PanelSection title='Transform' subTitle='px' />;
  }

  if (selectedTransformLayer && selectedTransformLayer.id !== selectedTextLayer.id) {
    return (
      <ArtworkLayerTransformSection layoutId={transformLayoutId} layer={selectedTransformLayer} />
    );
  }

  const transformDisabled = isTransformDisabled(selectedTextLayer);
  // Auto-height text: `useFitLayoutSync` rewrites the height from the measured content, so a
  // typed height (or one derived from an aspect lock) would snap straight back.
  const heightDisabled = transformDisabled || isAutoHeightText(selectedTextLayer);

  return (
    <PanelSection title='Transform' subTitle='px'>
      <AlignmentSection onAlign={handleAlign} showTitle={false} />

      <div className='flex flex-col gap-2'>
        <div className='flex gap-2 items-center'>
          <TextSizeInputs
            layerId={selectedTextLayerId}
            isMeshWarp={isMeshWarpSelected}
            width={selectedTextLayer.width}
            height={selectedTextLayer.height}
            onWidthChange={handleWidthChange}
            onHeightChange={handleHeightChange}
            widthDisabled={transformDisabled}
            heightDisabled={heightDisabled}
          />
          <Tooltip
            offset={6}
            content={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
          >
            <Button
              onPress={() => {
                if (!textLayerId) return;
                if (lockAspectRatio) {
                  setLayerAspectLock(textLayerId, null);
                  return;
                }
                if (selectedTextLayer && selectedTextLayer.height > 0) {
                  setLayerAspectLock(
                    textLayerId,
                    selectedTextLayer.width / selectedTextLayer.height,
                  );
                }
              }}
              isDisabled={heightDisabled}
              className={lockAspectRatio ? iconBtnActiveClass : iconBtnClass}
              aria-label={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            >
              <Link size={16} />
            </Button>
          </Tooltip>
        </div>
        <div className='flex gap-2 items-center'>
          <LabeledNumberInput
            icon={Rotate90}
            value={normalizeRotationDeg(selectedTextLayer.rotation + ancestorRotation)}
            onChange={(value) =>
              updateTextBounds({
                width: selectedTextLayer.width,
                height: selectedTextLayer.height,
                rotation: normalizeRotationDeg(value - ancestorRotation),
              })
            }
            min={-180}
            max={180}
            integerOnly
            allowNegative
            suffix='°'
            tooltip='Rotation'
          />
          <div className='flex gap-3 items-center'>
            <Tooltip content='Rotate 90°' offset={6}>
              <Button
                onPress={() =>
                  updateTextBounds({
                    width: selectedTextLayer.width,
                    height: selectedTextLayer.height,
                    rotation: normalizeRotationDeg(selectedTextLayer.rotation + 90),
                  })
                }
                aria-label='Rotate 90 degrees'
                className={iconBtnClass}
              >
                <Rotate90 className='w-4 h-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
            <Tooltip content='Flip horizontal' offset={6}>
              <Button
                onPress={() => handleFlip({ flipX: !selectedTextLayer.transform.flipX })}
                aria-label='Flip horizontally'
                className={selectedTextLayer.transform.flipX ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipHorizontalIcon className='w-4 h-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
            <Tooltip content='Flip vertical' offset={6}>
              <Button
                onPress={() => handleFlip({ flipY: !selectedTextLayer.transform.flipY })}
                aria-label='Flip vertically'
                className={selectedTextLayer.transform.flipY ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipVerticalIcon className='w-4 h-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>
    </PanelSection>
  );
}
