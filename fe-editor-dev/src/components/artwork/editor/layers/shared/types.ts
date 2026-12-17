import type Konva from 'konva';

export interface CanvasItemProps<T> {
  layoutId: string;
  layer: T;
  isSelected: boolean;
  isMultiSelected?: boolean;
  ancestorRotation?: number;
  onSelect: (isShift: boolean) => void;
  onDragStart?: (layerId: string, isSelected: boolean) => void;
  onDragEndSelect?: (layerId: string) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  onLayerDragMove?: (layerId: string, effectiveX: number, effectiveY: number) => void;
  onSnapDragMove?: (
    layerId: string,
    x: number,
    y: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number } | null;
  zoom?: number;
  onContextMenu?: (layerId: string, event: Konva.KonvaEventObject<MouseEvent>) => void;
}
