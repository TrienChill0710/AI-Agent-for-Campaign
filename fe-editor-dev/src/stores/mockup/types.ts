import type { ArtworkFillMode, ArtworkPlacement } from '@makeit-pod/core/shared/geometry/fit';
import type { BlendingMode, PrintAreaData, WarpData } from '@makeit-pod/core/mockup/model/mockup';

export type LeftPanelTab = 'print-area' | 'image' | 'layer' | 'mask' | null;

/** Identifies the type of layer currently selected in the editor */
export type LayerType = 'print-area' | 'mockup-image' | 'background';

/**
 * Represents a property value that may be "mixed" across multi-selected layers.
 * When all selected layers share the same value → `{ value: T; mixed: false }`.
 * When values differ → `{ value: undefined; mixed: true }`.
 */
export type MixedValue<T> = { value: T; mixed: false } | { value: undefined; mixed: true };

export type WarpSessionSnapshot = WarpData;

export interface EditorState {
  printArea: {
    left: number;
    top: number;
    width: number;
    height: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
  } | null;
  designImage: {
    url: string;
    left: number;
    top: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
  } | null;
}

export interface PendingPrintAreaConfig {
  width: number;
  height: number;
  dpi: number;
  patternColor: string;
  backgroundColor: string;
}

export type PolygonDrawingMode = 'idle' | 'drawing';

export interface PolygonPoint {
  x: number;
  y: number;
}

export interface RemoveBackgroundState {
  isProcessing: boolean;
  progress: number;
  error: string | null;
}

export type FlipType = 'horizontal' | 'vertical';

export type ToolType = 'select' | 'hand' | 'help';

export type UnitType = 'px' | 'in' | 'cm' | 'mm';

export interface ClipboardData {
  printAreaId: string;
  designImageUrl: string | null;
  snapshot?: PrintAreaData | null;
}

export interface PropertiesClipboardData {
  opacity: number;
  blendingMode: BlendingMode;
  artworkPlacement: ArtworkPlacement;
  artworkFillMode: ArtworkFillMode;
}
