'use client';

import type React from 'react';
import { useCallback, useRef } from 'react';
import { Button } from 'react-aria-components';
import { Link } from 'lucide-react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { AlignmentSection } from '@/components/editor/shared/AlignmentSection';
import FlipHorizontalIcon from '@/assets/icons/flip-horizontal.svg';
import FlipVerticalIcon from '@/assets/icons/flip-vertical.svg';
import Rotate90 from '@/assets/icons/rotate-90.svg';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { sumAncestorRotation } from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { setLayerAspectLock } from '@/lib/artwork/layerAspectLock';
import { useLayerAspectLock } from '@/hooks/artwork/editor/useLayerAspectLock';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { artworkTextWarps, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import {
  buildLayerAlignmentPatch,
  buildSelectionAbsoluteRotationPatches,
  buildSelectionDeltaRotationPatches,
  createSelectionTransformSnapshot,
  type SelectionTransformSnapshot,
} from '@makeit-pod/core/artwork/commands/selectionTransform';
import { applyLayerBounds } from '@/lib/artwork/applyLayerBounds';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import { iconBtnClass, iconBtnActiveClass } from '@/components/artwork/editor/panels/shared/styles';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';

export type TransformableLayerLike = SelectableArtworkLayer;

interface ArtworkLayerTransformSectionProps {
  layoutId: string | null;
  layer: TransformableLayerLike | null;
  /** W/H always keep this width/height ratio and the lock button is hidden (QR = 1). */
  fixedAspectRatio?: number;
}

type BoundsPatch = Partial<{
  xCoordinate: number;
  yCoordinate: number;
  width: number;
  height: number;
  rotation: number;
}>;

export default function ArtworkLayerTransformSection({
  layoutId,
  layer,
  fixedAspectRatio,
}: ArtworkLayerTransformSectionProps): React.ReactElement {
  const rotationSnapshotRef = useRef<SelectionTransformSnapshot | null>(null);
  const dimensionBaseRef = useRef<TransformableLayerLike | null>(null);

  const width = layer?.width ?? 0;
  const height = layer?.height ?? 0;
  const rotation = layer?.rotation ?? 0;
  const flipX = layer?.transform?.flipX ?? false;
  const flipY = layer?.transform?.flipY ?? false;
  const layerId = layer?.id ?? null;

  const layerLockKey = layerId ? String(layerId) : null;
  const lockedAspectRatio = useLayerAspectLock(layerLockKey);
  const lockAspectRatio = fixedAspectRatio !== undefined || lockedAspectRatio !== null;
  const aspectRatio = fixedAspectRatio ?? lockedAspectRatio ?? 1;

  const ancestorRotation = useArtworkEditorStore((state) => {
    if (!layerId) return 0;
    for (const item of state.layoutItems) {
      const selectableLayers = (item.layers ?? []).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, layerId);
      if (context) return sumAncestorRotation(context.ancestors);
    }
    return 0;
  });

  const updateBounds = useCallback(
    (patch: BoundsPatch) => {
      if (!layoutId || !layer) return;
      const store = useArtworkEditorStore.getState();
      applyLayerBounds(store, layoutId, dimensionBaseRef.current ?? layer, patch);
      if (!dimensionBaseRef.current) store.commitCanvas();
    },
    [layoutId, layer],
  );

  const handleDimensionFocus = useCallback(() => {
    if (layer && isArtworkObjectLayer(layer)) dimensionBaseRef.current = layer;
  }, [layer]);

  const handleDimensionBlur = useCallback(() => {
    if (!dimensionBaseRef.current) return;
    dimensionBaseRef.current = null;
    useArtworkEditorStore.getState().commitCanvas();
  }, []);

  const handleAlign = useCallback(
    (type: AlignmentType) => {
      if (!layoutId || !layerId || !layer) return;
      const state = useArtworkEditorStore.getState();
      const layout = state.layoutItems.find((item) => item.id === layoutId);
      if (!layout) return;

      updateBounds(
        buildLayerAlignmentPatch(artworkTextWarps, editorTextMeasurements, layer, layout, type),
      );
    },
    [layoutId, layerId, layer, updateBounds],
  );

  const handleFlip = useCallback(
    (patch: { flipX?: boolean; flipY?: boolean }) => {
      if (!layoutId || !layerId) return;
      const store = useArtworkEditorStore.getState();
      store.updateLayerTransform(layoutId, layerId, patch);
      store.commitCanvas();
    },
    [layoutId, layerId],
  );

  const handleWidthChange = useCallback(
    (value: number) => {
      if (lockAspectRatio) {
        updateBounds({
          width: value,
          height: Math.max(10, Math.round(value / aspectRatio)),
        });
      } else {
        updateBounds({ width: value });
      }
    },
    [lockAspectRatio, aspectRatio, updateBounds],
  );

  const handleHeightChange = useCallback(
    (value: number) => {
      if (lockAspectRatio) {
        updateBounds({
          height: value,
          width: Math.max(10, Math.round(value * aspectRatio)),
        });
      } else {
        updateBounds({ height: value });
      }
    },
    [lockAspectRatio, aspectRatio, updateBounds],
  );

  const handleRotationChange = useCallback(
    (value: number) => {
      if (!layoutId || !layer) return;
      if (isArtworkObjectLayer(layer)) {
        updateBounds({ rotation: normalizeRotationDeg(value - ancestorRotation) });
        return;
      }
      const store = useArtworkEditorStore.getState();
      if (!rotationSnapshotRef.current) {
        rotationSnapshotRef.current = createSelectionTransformSnapshot(
          artworkTextWarps,
          editorTextMeasurements,
          [layer],
          layer.rotation ?? 0,
        );
      }
      const { patches } = buildSelectionAbsoluteRotationPatches(
        artworkTextWarps,
        editorTextMeasurements,
        [layer],
        layer.rotation ?? 0,
        value - ancestorRotation,
        rotationSnapshotRef.current,
      );
      const patch = patches[0]?.patch;
      if (!patch) return;
      applyLayerBounds(store, layoutId, layer, patch);
      store.commitCanvas();
    },
    [layoutId, layer, ancestorRotation, updateBounds],
  );

  const handleRotate90 = useCallback(() => {
    if (!layoutId || !layer) return;
    if (isArtworkObjectLayer(layer)) {
      updateBounds({ rotation: normalizeRotationDeg((layer.rotation ?? 0) + 90) });
      return;
    }
    const store = useArtworkEditorStore.getState();
    const { patches } = buildSelectionDeltaRotationPatches(
      artworkTextWarps,
      editorTextMeasurements,
      [layer],
      layer.rotation ?? 0,
      90,
    );
    const patch = patches[0]?.patch;
    if (!patch) return;
    applyLayerBounds(store, layoutId, layer, patch);
    store.commitCanvas();
  }, [layoutId, layer, updateBounds]);

  const handleRotationFocus = useCallback(() => {
    rotationSnapshotRef.current = layer
      ? createSelectionTransformSnapshot(
          artworkTextWarps,
          editorTextMeasurements,
          [layer],
          layer.rotation ?? 0,
        )
      : null;
  }, [layer]);

  const handleRotationBlur = useCallback(() => {
    rotationSnapshotRef.current = null;
  }, []);

  return (
    <PanelSection title='Transform' subTitle='px'>
      <AlignmentSection onAlign={handleAlign} showTitle={false} />

      <div className='flex flex-col gap-2'>
        <div className='flex items-center gap-2'>
          <LabeledNumberInput
            label='W'
            value={width}
            onChange={handleWidthChange}
            onFocus={handleDimensionFocus}
            onBlur={handleDimensionBlur}
            commitOnBlur={layer != null && isArtworkObjectLayer(layer)}
            min={10}
            integerOnly
            tooltip='Width'
          />
          <LabeledNumberInput
            label='H'
            value={height}
            onChange={handleHeightChange}
            onFocus={handleDimensionFocus}
            onBlur={handleDimensionBlur}
            commitOnBlur={layer != null && isArtworkObjectLayer(layer)}
            min={10}
            integerOnly
            tooltip='Height'
          />
          {fixedAspectRatio === undefined && (
            <Tooltip content={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}>
              <Button
                onPress={() => {
                  if (!layerLockKey) return;
                  if (lockAspectRatio) {
                    setLayerAspectLock(layerLockKey, null);
                    return;
                  }
                  if (height > 0) setLayerAspectLock(layerLockKey, width / height);
                }}
                className={lockAspectRatio ? iconBtnActiveClass : iconBtnClass}
                aria-label={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
              >
                <Link size={16} />
              </Button>
            </Tooltip>
          )}
        </div>
        <div className='flex items-center gap-2'>
          <LabeledNumberInput
            icon={Rotate90}
            value={normalizeRotationDeg(rotation + ancestorRotation)}
            onChange={handleRotationChange}
            onFocus={handleRotationFocus}
            onBlur={handleRotationBlur}
            min={-180}
            max={180}
            integerOnly
            allowNegative
            tooltip='Rotation'
          />
          <div className='flex items-center gap-3'>
            <Tooltip content='Rotate 90°'>
              <Button
                onPress={handleRotate90}
                aria-label='Rotate 90 degrees'
                className={iconBtnClass}
              >
                <Rotate90 className='h-4 w-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
            <Tooltip content='Flip horizontal'>
              <Button
                onPress={() => handleFlip({ flipX: !flipX })}
                aria-label='Flip horizontally'
                className={flipX ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipHorizontalIcon className='h-4 w-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
            <Tooltip content='Flip vertical'>
              <Button
                onPress={() => handleFlip({ flipY: !flipY })}
                aria-label='Flip vertically'
                className={flipY ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipVerticalIcon className='h-4 w-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>
    </PanelSection>
  );
}
