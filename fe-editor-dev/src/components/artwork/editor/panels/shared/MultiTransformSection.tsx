'use client';

import type React from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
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
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { useArtworkMultiSelection } from '@/hooks/artwork/editor/useArtworkMultiSelection';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { aggregate, isMixed } from '@/components/artwork/editor/panels/shared/mixed';
import { artworkTextWarps, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import {
  buildSelectionAbsoluteRotationPatches,
  buildSelectionAlignmentPatches,
  buildSelectionDeltaRotationPatches,
  createSelectionTransformSnapshot,
  type SelectionAlignmentTarget,
  type SelectionTransformPatch,
  type SelectionTransformSnapshot,
} from '@makeit-pod/core/artwork/commands/selectionTransform';
import { applyLayerBounds } from '@/lib/artwork/applyLayerBounds';
import { buildWarpResizeEdit } from '@/components/artwork/editor/panels/multi/warpResizeEdit';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';

import { iconBtnClass, iconBtnActiveClass } from '@/components/artwork/editor/panels/shared/styles';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';

type LayoutOrigin = { x: number; y: number };

type RotationWorldContextItem = {
  layer: SelectableArtworkLayer;
  layoutId: string;
  origin: LayoutOrigin;
  worldLayer: SelectableArtworkLayer;
};

function applyTransformToLayer(
  store: ReturnType<typeof useArtworkEditorStore.getState>,
  layoutId: string,
  _layer: SelectableArtworkLayer,
  patch: { flipX?: boolean; flipY?: boolean },
): void {
  store.updateLayerTransform(layoutId, _layer.id, patch);
}

export default function ArtworkTransformSection(): React.ReactElement {
  const { layers, layoutOf } = useArtworkMultiSelection({ includeObjectChildren: true });
  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);
  const selectedLayers = useArtworkEditorStore((s) => s.selectedLayers);
  const boxRotation = useArtworkEditorStore((s) => s.multiSelectionBoxRotation);
  const setBoxRotation = useArtworkEditorStore((s) => s.setMultiSelectionBoxRotation);
  const [lockAspectRatio, setLockAspectRatio] = useState(false);
  const aspectRatioRef = useRef<number>(1);
  const rotationSnapshotRef = useRef<SelectionTransformSnapshot | null>(null);
  const layoutOriginById = useMemo(() => {
    const map = new Map<string, LayoutOrigin>();
    for (const layout of layoutItems) {
      map.set(layout.id, { x: layout.xCoordinate, y: layout.yCoordinate });
    }
    return map;
  }, [layoutItems]);

  const objectRootContext = useMemo(() => {
    if (selectedLayers.length !== 1) return null;
    const id = selectedLayers[0].id;
    for (const item of layoutItems) {
      const selectableLayers = (item.layers ?? []).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, id);
      if (!context) continue;
      return isArtworkObjectLayer(context.layer)
        ? {
            layoutId: item.id,
            layer: context.layer,
            ancestorRotation: sumAncestorRotation(context.ancestors),
          }
        : null;
    }
    return null;
  }, [layoutItems, selectedLayers]);

  const objectDimensionBaseRef = useRef<typeof objectRootContext>(null);

  const handleDimensionFocus = useCallback(() => {
    objectDimensionBaseRef.current = objectRootContext;
  }, [objectRootContext]);

  const handleDimensionBlur = useCallback(() => {
    if (!objectDimensionBaseRef.current) return;
    objectDimensionBaseRef.current = null;
    useArtworkEditorStore.getState().commitCanvas();
  }, []);

  const ancestorRotationById = useMemo(() => {
    const map = new Map<string, number>();
    for (const layer of layers) {
      for (const item of layoutItems) {
        const selectableLayers = (item.layers ?? []).filter(isSelectableArtworkLayer);
        const context = findNodeContext(selectableLayers, layer.id);
        if (context) {
          map.set(layer.id, sumAncestorRotation(context.ancestors));
          break;
        }
      }
    }
    return map;
  }, [layers, layoutItems]);
  const ancestorValues = layers.map((l) => ancestorRotationById.get(l.id) ?? 0);
  const commonAncestorRotation =
    ancestorValues.length > 0 && ancestorValues.every((v) => v === ancestorValues[0])
      ? ancestorValues[0]
      : 0;

  const widthAgg = aggregate(layers, (l) => l.width);
  const heightAgg = aggregate(layers, (l) => l.height);
  const rotationAgg = aggregate(layers, (l) =>
    normalizeRotationDeg(l.rotation + (ancestorRotationById.get(l.id) ?? 0)),
  );
  const flipXAll = layers.length > 0 && layers.every((l) => l.transform?.flipX ?? false);
  const flipYAll = layers.length > 0 && layers.every((l) => l.transform?.flipY ?? false);
  const widthDisplayMixed = !objectRootContext && isMixed(widthAgg);
  const widthDisplayValue = objectRootContext
    ? objectRootContext.layer.width
    : isMixed(widthAgg)
      ? null
      : widthAgg;
  const heightDisplayMixed = !objectRootContext && isMixed(heightAgg);
  const heightDisplayValue = objectRootContext
    ? objectRootContext.layer.height
    : isMixed(heightAgg)
      ? null
      : heightAgg;
  const rotationDisplayMixed = !objectRootContext && isMixed(rotationAgg);
  const rotationDisplayValue = objectRootContext
    ? normalizeRotationDeg(
        (objectRootContext.layer.rotation ?? 0) + objectRootContext.ancestorRotation,
      )
    : isMixed(rotationAgg)
      ? null
      : rotationAgg;

  const eachLayer = useCallback(
    (
      run: (
        store: ReturnType<typeof useArtworkEditorStore.getState>,
        layoutId: string,
        layer: SelectableArtworkLayer,
      ) => void,
    ) => {
      if (layers.length === 0) return;
      const store = useArtworkEditorStore.getState();
      for (const layer of layers) {
        const layoutId = layoutOf.get(layer.id);
        if (layoutId) run(store, layoutId, layer);
      }
      store.commitCanvas();
    },
    [layers, layoutOf],
  );

  const getRotationWorldContext = useCallback((): RotationWorldContextItem[] => {
    return layers.flatMap((layer) => {
      const layoutId = layoutOf.get(layer.id);
      if (!layoutId) return [];
      const origin = layoutOriginById.get(layoutId) ?? { x: 0, y: 0 };
      const worldLayer: SelectableArtworkLayer = {
        ...layer,
        xCoordinate: layer.xCoordinate + origin.x,
        yCoordinate: layer.yCoordinate + origin.y,
      };
      return [
        {
          layer,
          layoutId,
          origin,
          worldLayer,
        },
      ];
    });
  }, [layers, layoutOf, layoutOriginById]);

  const applyWorldRotationPatches = useCallback(
    (
      store: ReturnType<typeof useArtworkEditorStore.getState>,
      context: RotationWorldContextItem[],
      patches: SelectionTransformPatch[],
    ) => {
      const contextById = new Map(context.map((item) => [item.layer.id, item]));
      for (const { layer: worldLayer, patch } of patches) {
        const item = contextById.get(worldLayer.id);
        if (!item) continue;
        applyLayerBounds(store, item.layoutId, item.layer, {
          xCoordinate: patch.xCoordinate - item.origin.x,
          yCoordinate: patch.yCoordinate - item.origin.y,
          rotation: patch.rotation,
        });
      }
    },
    [],
  );

  const handleAlign = useCallback(
    (type: AlignmentType) => {
      const store = useArtworkEditorStore.getState();
      const selectedIds = new Set(selectedLayers.map((layer) => layer.id));
      const targets: SelectionAlignmentTarget[] = [];
      for (const layout of store.layoutItems) {
        for (const layer of layout.layers ?? []) {
          if (isSelectableArtworkLayer(layer) && selectedIds.has(layer.id)) {
            targets.push({ layoutId: layout.id, layer, frame: layout });
          }
        }
      }

      for (const { layoutId, layer, patch } of buildSelectionAlignmentPatches(
        artworkTextWarps,
        editorTextMeasurements,
        targets,
        type,
      )) {
        applyLayerBounds(store, layoutId, layer, patch);
      }
      if (targets.length > 0) store.commitCanvas();
    },
    [selectedLayers],
  );

  const handleWidthChange = useCallback(
    (value: number) => {
      if (objectRootContext) {
        const base = objectDimensionBaseRef.current ?? objectRootContext;
        const root = base.layer;
        const ratio = lockAspectRatio
          ? root.height > 0
            ? root.width / root.height
            : aspectRatioRef.current
          : null;
        const store = useArtworkEditorStore.getState();
        applyLayerBounds(store, base.layoutId, root, {
          width: value,
          ...(ratio ? { height: Math.max(10, Math.round(value / ratio)) } : {}),
        });
        if (!objectDimensionBaseRef.current) store.commitCanvas();
        return;
      }
      if (layers.length === 0) return;

      const store = useArtworkEditorStore.getState();
      const edits: Parameters<typeof store.batchUpdateTextLayers>[0] = [];

      for (const layer of layers) {
        const layoutId = layoutOf.get(layer.id);
        if (!layoutId || !isArtworkTextLayer(layer)) continue;

        const ratio = lockAspectRatio
          ? layer.height > 0
            ? layer.width / layer.height
            : aspectRatioRef.current
          : null;
        const nextWidth = value;
        const nextHeight = ratio ? Math.max(10, Math.round(value / ratio)) : layer.height;

        const warpEdit = buildWarpResizeEdit(layer, nextWidth, nextHeight);
        edits.push({
          layoutId,
          layerId: layer.id,
          bounds: { width: nextWidth, height: nextHeight, rotation: layer.rotation },
          ...warpEdit,
        });
      }

      if (edits.length > 0) store.batchUpdateTextLayers(edits);
      store.commitCanvas();
    },
    [layers, layoutOf, lockAspectRatio, objectRootContext],
  );

  const handleHeightChange = useCallback(
    (value: number) => {
      if (objectRootContext) {
        const base = objectDimensionBaseRef.current ?? objectRootContext;
        const root = base.layer;
        const ratio = lockAspectRatio
          ? root.height > 0
            ? root.width / root.height
            : aspectRatioRef.current
          : null;
        const store = useArtworkEditorStore.getState();
        applyLayerBounds(store, base.layoutId, root, {
          height: value,
          ...(ratio ? { width: Math.max(10, Math.round(value * ratio)) } : {}),
        });
        if (!objectDimensionBaseRef.current) store.commitCanvas();
        return;
      }
      if (layers.length === 0) return;

      const store = useArtworkEditorStore.getState();
      const edits: Parameters<typeof store.batchUpdateTextLayers>[0] = [];

      for (const layer of layers) {
        const layoutId = layoutOf.get(layer.id);
        if (!layoutId || !isArtworkTextLayer(layer)) continue;

        const ratio = lockAspectRatio
          ? layer.height > 0
            ? layer.width / layer.height
            : aspectRatioRef.current
          : null;
        const nextHeight = value;
        const nextWidth = ratio ? Math.max(10, Math.round(value * ratio)) : layer.width;

        const warpEdit = buildWarpResizeEdit(layer, nextWidth, nextHeight);
        edits.push({
          layoutId,
          layerId: layer.id,
          bounds: { width: nextWidth, height: nextHeight, rotation: layer.rotation },
          ...warpEdit,
        });
      }

      if (edits.length > 0) store.batchUpdateTextLayers(edits);
      store.commitCanvas();
    },
    [layers, layoutOf, lockAspectRatio, objectRootContext],
  );

  const handleRotationChange = useCallback(
    (value: number) => {
      if (objectRootContext) {
        const store = useArtworkEditorStore.getState();
        store.updateLayerBounds(objectRootContext.layoutId, objectRootContext.layer.id, {
          rotation: normalizeRotationDeg(value - objectRootContext.ancestorRotation),
        });
        store.commitCanvas();
        return;
      }
      const rotationContext = getRotationWorldContext();
      if (rotationContext.length === 0) return;
      const worldLayers = rotationContext.map((item) => item.worldLayer);
      const store = useArtworkEditorStore.getState();
      if (!rotationSnapshotRef.current) {
        rotationSnapshotRef.current = createSelectionTransformSnapshot(
          artworkTextWarps,
          editorTextMeasurements,
          worldLayers,
          boxRotation,
        );
      }
      const { patches, nextBoxRotation } = buildSelectionAbsoluteRotationPatches(
        artworkTextWarps,
        editorTextMeasurements,
        worldLayers,
        boxRotation,
        value - commonAncestorRotation,
        rotationSnapshotRef.current,
      );
      applyWorldRotationPatches(store, rotationContext, patches);
      setBoxRotation(nextBoxRotation);
      store.commitCanvas();
    },
    [
      applyWorldRotationPatches,
      boxRotation,
      commonAncestorRotation,
      getRotationWorldContext,
      objectRootContext,
      setBoxRotation,
    ],
  );

  const handleRotate90 = useCallback(() => {
    if (objectRootContext) {
      const store = useArtworkEditorStore.getState();
      store.updateLayerBounds(objectRootContext.layoutId, objectRootContext.layer.id, {
        rotation: normalizeRotationDeg((objectRootContext.layer.rotation ?? 0) + 90),
      });
      store.commitCanvas();
      return;
    }
    const rotationContext = getRotationWorldContext();
    if (rotationContext.length === 0) return;
    const worldLayers = rotationContext.map((item) => item.worldLayer);
    const store = useArtworkEditorStore.getState();
    const { patches, nextBoxRotation } = buildSelectionDeltaRotationPatches(
      artworkTextWarps,
      editorTextMeasurements,
      worldLayers,
      boxRotation,
      90,
    );
    applyWorldRotationPatches(store, rotationContext, patches);
    setBoxRotation(nextBoxRotation);
    store.commitCanvas();
  }, [
    applyWorldRotationPatches,
    boxRotation,
    getRotationWorldContext,
    objectRootContext,
    setBoxRotation,
  ]);

  const handleRotationFocus = useCallback(() => {
    const rotationContext = getRotationWorldContext();
    rotationSnapshotRef.current = createSelectionTransformSnapshot(
      artworkTextWarps,
      editorTextMeasurements,
      rotationContext.map((item) => item.worldLayer),
      boxRotation,
    );
  }, [boxRotation, getRotationWorldContext]);

  const handleRotationBlur = useCallback(() => {
    rotationSnapshotRef.current = null;
  }, []);

  const handleFlip = useCallback(
    (axis: 'flipX' | 'flipY') => {
      eachLayer((store, layoutId, layer) => {
        applyTransformToLayer(store, layoutId, layer, {
          [axis]: !(layer.transform?.[axis] ?? false),
        });
      });
    },
    [eachLayer],
  );

  return (
    <PanelSection title='Transform' subTitle='px'>
      <AlignmentSection onAlign={handleAlign} showTitle={false} />

      <div className='flex flex-col gap-2'>
        <div className='flex items-center gap-2'>
          <LabeledNumberInput
            label='W'
            value={widthDisplayValue}
            isMixed={widthDisplayMixed}
            displayValue={widthDisplayMixed ? '' : undefined}
            placeholder={widthDisplayMixed ? 'Mixed' : undefined}
            onChange={handleWidthChange}
            onFocus={handleDimensionFocus}
            onBlur={handleDimensionBlur}
            commitOnBlur={objectRootContext != null}
            min={10}
            integerOnly
            tooltip='Width'
          />
          <LabeledNumberInput
            label='H'
            value={heightDisplayValue}
            isMixed={heightDisplayMixed}
            displayValue={heightDisplayMixed ? '' : undefined}
            placeholder={heightDisplayMixed ? 'Mixed' : undefined}
            onChange={handleHeightChange}
            onFocus={handleDimensionFocus}
            onBlur={handleDimensionBlur}
            commitOnBlur={objectRootContext != null}
            min={10}
            integerOnly
            tooltip='Height'
          />
          <Tooltip content={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}>
            <Button
              onPress={() => {
                if (
                  !lockAspectRatio &&
                  !widthDisplayMixed &&
                  !heightDisplayMixed &&
                  widthDisplayValue != null &&
                  heightDisplayValue != null &&
                  heightDisplayValue > 0
                ) {
                  aspectRatioRef.current = widthDisplayValue / heightDisplayValue;
                }
                setLockAspectRatio((prev) => !prev);
              }}
              className={lockAspectRatio ? iconBtnActiveClass : iconBtnClass}
              aria-label={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            >
              <Link size={16} />
            </Button>
          </Tooltip>
        </div>
        <div className='flex items-center gap-2'>
          <LabeledNumberInput
            icon={Rotate90}
            value={rotationDisplayValue}
            isMixed={rotationDisplayMixed}
            displayValue={rotationDisplayMixed ? '' : undefined}
            placeholder={rotationDisplayMixed ? 'Mixed' : undefined}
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
                onPress={() => handleFlip('flipX')}
                aria-label='Flip horizontally'
                className={flipXAll ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipHorizontalIcon className='h-4 w-4 text-(--content-neutral-medium)' />
              </Button>
            </Tooltip>
            <Tooltip content='Flip vertical'>
              <Button
                onPress={() => handleFlip('flipY')}
                aria-label='Flip vertically'
                className={flipYAll ? iconBtnActiveClass : iconBtnClass}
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
