import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type RefObject } from 'react';
import type Konva from 'konva';
import {
  computeGroupToolbarGeometry,
  computePrintAreaToolbarStyle,
  type PrintAreaToolbarGeometry,
} from '@/lib/editor/printAreaToolbarPosition';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import { useMockupEditorStore } from '@/stores/mockup';
import {
  applyLinear,
  getStoredWarpBounds,
  printAreaLinearAttrs,
} from '@/lib/editor/warp/warpBounds';
import { MOCKUP_IMAGE_NODE_ID } from '@/components/mockup/editor/nodes/MockupImageNode';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

interface UseLiveToolbarSyncParams {
  containerRef: RefObject<HTMLDivElement | null>;
  scale: number;
  containerHeight: number;
  printAreas: PrintAreaData[];
  selectedLayerType: string | null;
  selectedPrintArea: PrintAreaData | undefined;
  selectedPrintAreaIds: string[];
  groupRotation: number;
}

function getPrintAreaToolbarBox(pa: PrintAreaData) {
  const bounds = getStoredWarpBounds(pa);
  if (!bounds) return { left: pa.left, top: pa.top, width: pa.width, height: pa.height };
  const offset = applyLinear(printAreaLinearAttrs(pa), bounds);
  return {
    left: pa.left + offset.x,
    top: pa.top + offset.y,
    width: bounds.width,
    height: bounds.height,
  };
}

const printAreaToolbarGeometry = (pa: PrintAreaData): PrintAreaToolbarGeometry => ({
  ...getPrintAreaToolbarBox(pa),
  rotation: effectiveSkewRotation(pa),
  scaleX: pa.scaleX ?? 1,
  scaleY: effectiveSkewScaleY(pa),
  skewX: skewDegToKonva(pa.skewX),
  skewY: skewDegToKonva(pa.skewY),
});

const nodeToolbarGeometry = (node: Konva.Node): PrintAreaToolbarGeometry => ({
  left: node.x(),
  top: node.y(),
  width: node.width(),
  height: node.height(),
  rotation: node.rotation(),
  scaleX: node.scaleX(),
  scaleY: node.scaleY(),
  skewX: node.skewX(),
  skewY: node.skewY(),
});

export function useLiveToolbarSync({
  containerRef,
  scale,
  containerHeight,
  printAreas,
  selectedLayerType,
  selectedPrintArea,
  selectedPrintAreaIds,
  groupRotation,
}: UseLiveToolbarSyncParams) {
  const groupRotationRef = useRef(groupRotation);
  groupRotationRef.current = groupRotation;
  const toolbarRef = useRef<HTMLDivElement>(null);
  const toolbarRafRef = useRef<number | null>(null);
  const toolbarPendingNodeRef = useRef<Konva.Node | null>(null);
  const toolbarPendingDataRef = useRef<any>(null);
  const toolbarPendingTypeRef = useRef<'print-area' | 'mockup-image' | null>(null);
  const toolbarScaleRef = useRef(scale);
  toolbarScaleRef.current = scale;
  const toolbarContainerHeightRef = useRef(containerHeight);
  toolbarContainerHeightRef.current = containerHeight;

  const applyLiveToolbarStyle = useCallback(() => {
    toolbarRafRef.current = null;
    const el = toolbarRef.current;
    const node = toolbarPendingNodeRef.current;
    const data = toolbarPendingDataRef.current;
    const type = toolbarPendingTypeRef.current;
    if (!el || !node || !data || !type) return;

    const groupIds = useMockupEditorStore.getState().selectedPrintAreaIds;
    const layer = node.getLayer();
    const groupNodes =
      type === 'print-area' && layer && groupIds.length > 1
        ? groupIds.map((id) => layer.findOne(`#${id}`)).filter((n): n is Konva.Node => !!n)
        : [];

    const style = computePrintAreaToolbarStyle(
      groupNodes.length > 1
        ? computeGroupToolbarGeometry(groupNodes.map(nodeToolbarGeometry), groupRotationRef.current)
        : nodeToolbarGeometry(node),
      toolbarScaleRef.current,
      toolbarContainerHeightRef.current,
    );

    const rect = containerRef.current?.getBoundingClientRect();
    if (style.left != null) el.style.left = `${(rect?.left ?? 0) + Number(style.left)}px`;
    if (style.top != null) el.style.top = `${(rect?.top ?? 0) + Number(style.top)}px`;
    if (typeof style.transform === 'string') el.style.transform = style.transform;
  }, [containerRef]);

  const scheduleLiveToolbarSync = useCallback(
    (id: string, node: Konva.Node) => {
      const state = useMockupEditorStore.getState();
      if (id !== state.selectedNodeId && !state.selectedPrintAreaIds.includes(id)) return;

      if (id === MOCKUP_IMAGE_NODE_ID) {
        toolbarPendingTypeRef.current = 'mockup-image';
        toolbarPendingDataRef.current = state.mockupImageTransform;
      } else {
        const data = printAreas.find((pa) => pa.id === id);
        if (!data) return;
        toolbarPendingTypeRef.current = 'print-area';
        toolbarPendingDataRef.current = data;
      }

      toolbarPendingNodeRef.current = node;
      if (toolbarRafRef.current !== null) return;
      toolbarRafRef.current = requestAnimationFrame(applyLiveToolbarStyle);
    },
    [applyLiveToolbarStyle, printAreas],
  );

  useEffect(
    () => () => {
      if (toolbarRafRef.current !== null) {
        cancelAnimationFrame(toolbarRafRef.current);
        toolbarRafRef.current = null;
      }
    },
    [],
  );

  const mockupImageTransform = useMockupEditorStore((s) => s.mockupImageTransform);
  const toolbarStyle = useMemo(
    () =>
      (() => {
        const groupPrintAreas =
          selectedPrintAreaIds.length > 1
            ? printAreas.filter((pa) => selectedPrintAreaIds.includes(pa.id))
            : [];
        const localStyle =
          selectedLayerType === 'print-area' && selectedPrintArea
            ? computePrintAreaToolbarStyle(
                groupPrintAreas.length > 1
                  ? computeGroupToolbarGeometry(
                      groupPrintAreas.map(printAreaToolbarGeometry),
                      groupRotation,
                    )
                  : printAreaToolbarGeometry(selectedPrintArea),
                scale,
                containerHeight,
              )
            : selectedLayerType === 'mockup-image'
              ? computePrintAreaToolbarStyle(
                  {
                    left: mockupImageTransform.x,
                    top: mockupImageTransform.y,
                    width: mockupImageTransform.width,
                    height: mockupImageTransform.height,
                    rotation: mockupImageTransform.rotation ?? 0,
                    scaleX: mockupImageTransform.scaleX ?? 1,
                    scaleY: mockupImageTransform.scaleY ?? 1,
                  },
                  scale,
                  containerHeight,
                )
              : undefined;

        if (!localStyle) return undefined;

        const rect = containerRef.current?.getBoundingClientRect();
        return {
          ...localStyle,
          position: 'fixed',
          left: localStyle.left == null ? undefined : (rect?.left ?? 0) + Number(localStyle.left),
          top: localStyle.top == null ? undefined : (rect?.top ?? 0) + Number(localStyle.top),
          zIndex: 30,
        } satisfies CSSProperties;
      })(),
    [
      selectedLayerType,
      selectedPrintArea,
      selectedPrintAreaIds,
      printAreas,
      groupRotation,
      mockupImageTransform,
      scale,
      containerHeight,
      containerRef,
    ],
  );

  return { toolbarRef, toolbarStyle, scheduleLiveToolbarSync };
}
