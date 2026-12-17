'use client';

import type Konva from 'konva';
import { useEffect, useRef, useState } from 'react';
import { Circle, Line } from 'react-konva';
import { useWarpCanvasActions, useWarpOverlayPresentation } from '@/hooks/editor/warp';
import {
  PA_CORNER_RADIUS,
  PA_CORNER_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
  PA_TRANSFORM_BORDER_WIDTH,
} from '@/lib/editor/printAreaHandleStyles';
import { useMockupEditorStore } from '@/stores/mockup';

const ARM_HANDLE_RADIUS = 4;
const ARM_LINE_WIDTH = 2;
const HANDLE_HIT_STROKE_WIDTH = 10;
const SELECTED_HANDLE_FILL = '#000000';
const INSERT_MARKER_NAME = 'warp-insert-marker';
const INSERT_MARKER_RADIUS = 5;
const INSERT_MARKER_FILL = 'rgba(255,255,255,0.2)';
const INSERT_CLICK_MAX_MS = 200;
const ADD_HANDLE_CURSOR = 'url("/icons/cursor-add.svg") 1 1, copy';
const HANDLE_CURSOR = 'move';

type WarpPointerEvent = Konva.KonvaEventObject<MouseEvent | TouchEvent>;

const setCursor = (e: WarpPointerEvent, cursor: string) => {
  const container = e.target.getStage()?.container();
  if (container) container.style.cursor = cursor;
};

const stopBubble = (e: WarpPointerEvent) => {
  e.cancelBubble = true;
};

export const PrintAreaWarpOverlay = () => {
  const { updateMeshHandle, updateArm, addMeshKnotAtLayerPoint, removeMeshKnot, translateWarp } =
    useWarpCanvasActions();
  const { printArea, outline, gridLines, handles } = useWarpOverlayPresentation();
  const stageRef = useMockupEditorStore((s) => s.stageRef);
  const [selection, setSelection] = useState<{ index: number; count: number } | null>(null);
  const selectedIndex = selection?.count === handles.length ? selection.index : null;
  const selectedHandle = handles.find((handle) => handle.index === selectedIndex) ?? null;
  const [marker, setMarker] = useState<{ x: number; y: number; count: number } | null>(null);
  const insertMarker = marker?.count === handles.length ? marker : null;
  const pressedAtRef = useRef(0);
  const markerDragRef = useRef(false);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const removeSelectedRef = useRef(() => {});
  const placedRef = useRef<{ x: number; y: number }[]>([]);
  const selectHandle = (index: number) => setSelection({ index, count: handles.length });

  useEffect(() => {
    const stage = stageRef?.current;
    if (!stage) return;

    const deselect = () => setSelection(null);
    const press = (e: WarpPointerEvent) => {
      pressedAtRef.current = performance.now();
      if (e.target.name() !== INSERT_MARKER_NAME) setMarker(null);
    };
    stage.on('click.warpOverlay tap.warpOverlay', deselect);
    stage.on('mousedown.warpOverlay touchstart.warpOverlay', press);
    return () => {
      stage.off('click.warpOverlay tap.warpOverlay');
      stage.off('mousedown.warpOverlay touchstart.warpOverlay');
      stage.container().style.cursor = '';
    };
  }, [stageRef]);

  removeSelectedRef.current = () => {
    if (selectedIndex !== null && removeMeshKnot(selectedIndex)) setSelection(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      removeSelectedRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const meshKey = handles.map((handle) => `${handle.x},${handle.y}`).join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: the marker goes whenever the mesh changes
  useEffect(() => {
    if (markerDragRef.current) return;
    placedRef.current = [];
    setMarker(null);
  }, [meshKey]);

  if (!printArea || handles.length === 0) return null;

  const startDrag = (x: number, y: number) => {
    dragOriginRef.current = { x, y };
  };

  const constrainedPosition = (e: Konva.KonvaEventObject<DragEvent>) => {
    const origin = dragOriginRef.current;
    if (e.evt.shiftKey && origin) {
      const position = e.target.position();
      if (Math.abs(position.x - origin.x) > Math.abs(position.y - origin.y)) e.target.y(origin.y);
      else e.target.x(origin.x);
    }
    return e.target.position();
  };

  const moveWarpWithMarker = (e: Konva.KonvaEventObject<DragEvent>, persist = false) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const position = e.target.position();
    translateWarp({ x: position.x - origin.x, y: position.y - origin.y }, persist);
    dragOriginRef.current = position;
    if (!persist) return;
    setMarker({ x: position.x, y: position.y, count: handles.length });
    requestAnimationFrame(() => {
      markerDragRef.current = false;
    });
  };

  const isQuickClick = () => performance.now() - pressedAtRef.current < INSERT_CLICK_MAX_MS;

  const placeMarker = (e: WarpPointerEvent) => {
    e.cancelBubble = true;
    setSelection(null);
    const pointer = e.target.getLayer()?.getRelativePointerPosition();
    if (!pointer || !isQuickClick()) return;
    placedRef.current = [{ x: pointer.x, y: pointer.y }, ...placedRef.current].slice(0, 2);
    setMarker({ x: pointer.x, y: pointer.y, count: handles.length });
  };

  const addHandle = (e: WarpPointerEvent) => {
    e.cancelBubble = true;
    if (!insertMarker || !isQuickClick()) return;
    addMeshKnotAtLayerPoint({ x: insertMarker.x, y: insertMarker.y });
    placedRef.current = [];
    setMarker(null);
  };

  const addHandleAtPointer = (e: WarpPointerEvent) => {
    e.cancelBubble = true;
    const pointer = e.target.getLayer()?.getRelativePointerPosition();
    const placed = placedRef.current[1];
    if (!pointer || !placed) return;
    if (Math.hypot(pointer.x - placed.x, pointer.y - placed.y) > INSERT_MARKER_RADIUS) return;
    addMeshKnotAtLayerPoint(placed);
    placedRef.current = [];
    setMarker(null);
  };

  const hoverCursor = (cursor: string) => ({
    onMouseEnter: (e: WarpPointerEvent) => setCursor(e, cursor),
    onMouseLeave: (e: WarpPointerEvent) => setCursor(e, ''),
  });

  return (
    <>
      <Line
        points={outline}
        bezier
        closed
        fill='rgba(17,136,255,0.001)'
        stroke={PA_HANDLE_BRAND}
        strokeWidth={PA_TRANSFORM_BORDER_WIDTH}
        lineJoin='round'
        onClick={placeMarker}
        onTap={placeMarker}
        onDblClick={addHandleAtPointer}
        onDblTap={addHandleAtPointer}
        {...hoverCursor(ADD_HANDLE_CURSOR)}
      />

      {gridLines.map((gridLine) => (
        <Line
          key={gridLine.key}
          points={gridLine.points}
          bezier
          stroke={PA_HANDLE_BRAND}
          strokeWidth={PA_CORNER_STROKE_WIDTH}
          listening={false}
        />
      ))}

      {selectedHandle && (
        <>
          {selectedHandle.arms.map((arm) => (
            <Line
              key={`${arm.key}-line`}
              points={[selectedHandle.x, selectedHandle.y, arm.x, arm.y]}
              stroke={PA_HANDLE_FILL}
              strokeWidth={ARM_LINE_WIDTH}
              listening={false}
            />
          ))}
          {selectedHandle.arms.map((arm) => (
            <Circle
              key={arm.key}
              x={arm.x}
              y={arm.y}
              radius={ARM_HANDLE_RADIUS}
              fill={PA_HANDLE_FILL}
              stroke={PA_HANDLE_BRAND}
              strokeWidth={PA_CORNER_STROKE_WIDTH}
              hitStrokeWidth={HANDLE_HIT_STROKE_WIDTH}
              draggable
              onClick={stopBubble}
              onTap={stopBubble}
              onDragStart={() => startDrag(arm.x, arm.y)}
              onDragMove={(e) => updateArm(selectedHandle.index, arm.side, constrainedPosition(e))}
              onDragEnd={(e) =>
                updateArm(selectedHandle.index, arm.side, constrainedPosition(e), true)
              }
              {...hoverCursor(HANDLE_CURSOR)}
            />
          ))}
        </>
      )}

      {handles.map((handle) => {
        const isSelected = handle.index === selectedIndex;

        return (
          <Circle
            key={handle.key}
            x={handle.x}
            y={handle.y}
            radius={PA_CORNER_RADIUS}
            fill={isSelected ? SELECTED_HANDLE_FILL : PA_HANDLE_FILL}
            stroke={isSelected ? PA_HANDLE_FILL : PA_HANDLE_BRAND}
            strokeWidth={PA_CORNER_STROKE_WIDTH}
            hitStrokeWidth={HANDLE_HIT_STROKE_WIDTH}
            draggable
            onClick={(e) => {
              e.cancelBubble = true;
              selectHandle(handle.index);
            }}
            onTap={(e) => {
              e.cancelBubble = true;
              selectHandle(handle.index);
            }}
            onDragStart={() => {
              selectHandle(handle.index);
              startDrag(handle.x, handle.y);
            }}
            onDragMove={(e) => updateMeshHandle(handle.index, constrainedPosition(e))}
            onDragEnd={(e) => updateMeshHandle(handle.index, constrainedPosition(e), true)}
            {...hoverCursor(HANDLE_CURSOR)}
          />
        );
      })}

      {insertMarker && (
        <Circle
          name={INSERT_MARKER_NAME}
          x={insertMarker.x}
          y={insertMarker.y}
          radius={INSERT_MARKER_RADIUS}
          fill={INSERT_MARKER_FILL}
          stroke={PA_HANDLE_BRAND}
          strokeWidth={ARM_LINE_WIDTH}
          draggable
          onDragStart={() => {
            markerDragRef.current = true;
            startDrag(insertMarker.x, insertMarker.y);
          }}
          onDragMove={(e) => moveWarpWithMarker(e)}
          onDragEnd={(e) => moveWarpWithMarker(e, true)}
          onClick={addHandle}
          onTap={addHandle}
          {...hoverCursor(ADD_HANDLE_CURSOR)}
        />
      )}
    </>
  );
};
