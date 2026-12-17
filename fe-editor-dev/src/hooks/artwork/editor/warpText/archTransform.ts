import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type {
  ArtworkTextDistortWarpPayload,
  ArtworkTextWaveWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  defaultDistortPoints,
  resetDistortPoints,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import {
  clampCurve,
  getWaveMeshMinMax,
  resolveWaveDisplayKnots,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { canvasGestureState } from '@/lib/artwork/canvasGestureState';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { textBaseGeometryCache } from '@/lib/artwork/textMeasurements';
import { inkBox } from '@/lib/artwork/textInsertion';

export const ARCH_DEFAULT_AMOUNT = 80;
export const ARCH_MIN_AMOUNT = -100;

export type ArchTarget = { layoutId: string; layer: ArtworkTextLayer };

export function wavePayloadOf(layer: ArtworkTextLayer): ArtworkTextWaveWarpPayload | null {
  return layer.warp.type === 'wave' ? (layer.warp.payload as ArtworkTextWaveWarpPayload) : null;
}

export function editableWarpPayloadOf(
  layer: ArtworkTextLayer,
): ArtworkTextWaveWarpPayload | ArtworkTextDistortWarpPayload | null {
  if (layer.warp.type === 'distort') return layer.warp.payload as ArtworkTextDistortWarpPayload;
  return wavePayloadOf(layer);
}

function currentLayer({ layoutId, layer }: ArchTarget): ArtworkTextLayer {
  const layout = useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId);
  const selectable = (layout?.layers ?? []).filter(isSelectableArtworkLayer);
  const found = findNodeContext(selectable, layer.id)?.layer;
  return found && isArtworkTextLayer(found) ? found : layer;
}

export function archFrameHeight(
  payload: ArtworkTextWaveWarpPayload,
  width: number,
  fontSize: number,
): number {
  const mesh = getWaveMeshMinMax({ ...payload, heightScale: 1 }, width, fontSize);
  return Math.max(1, Math.round(mesh.maxY - mesh.minY));
}

export function writeWavePayload(target: ArchTarget, next: ArtworkTextWaveWarpPayload): void {
  const { layoutId } = target;
  const layer = currentLayer(target);
  const store = useArtworkEditorStore.getState();
  store.updateTextWarp(layoutId, layer.id, {
    type: 'wave',
    payload: { ...next, heightScale: 1 },
  });
  const height = archFrameHeight(next, layer.width, layer.font.size);
  if (height !== Math.round(layer.height)) store.updateTextBounds(layoutId, layer.id, { height });
}

const commit = () => useArtworkEditorStore.getState().commitCanvas();

export function applyArch(target: ArchTarget): void {
  writeWavePayload(target, {
    preset: 'arch',
    curve: ARCH_DEFAULT_AMOUNT,
    mode: 'transform',
    customKnots: undefined,
  });
  commit();
}

// While the slider is dragged the knots are previewed like a handle drag (no store write,
// which re-renders the whole editor); the amount is written once on release.
let previewedAmount: { target: ArchTarget; amount: number } | null = null;

function previewArchAmount(target: ArchTarget, amount: number): boolean {
  const layer = currentLayer(target);
  const payload = wavePayloadOf(layer);
  const preview = waveDragState.externalPreview;
  if (!payload || preview?.layerId !== layer.id) {
    return false;
  }
  waveDragState.active = true;
  waveDragState.activeLayerId = layer.id;
  waveDragState.justDragged = false;
  const next = { ...payload, curve: clampCurve(amount) };
  const offset = angleCentreOffset(layer, payload, next);
  const knots = resolveWaveDisplayKnots({ ...next, heightScale: 1 }, layer.width, layer.font.size);
  preview.push(
    offset
      ? knots.map((k) => ({ ...k, point: { x: k.point.x + offset.x, y: k.point.y + offset.y } }))
      : knots,
  );
  previewedAmount = { target, amount };
  return true;
}

function endArchPreview(): void {
  if (!previewedAmount) return;
  waveDragState.externalPreview?.clear();
  waveDragState.active = false;
  waveDragState.activeLayerId = null;
  waveDragState.previewKnots = null;
  waveDragState.previewBounds = null;
  waveDragState.liveGeometry = null;
  const { target, amount } = previewedAmount;
  previewedAmount = null;
  writeCurve(target, amount);
}

function writeCurve(target: ArchTarget, amount: number): void {
  const layer = currentLayer(target);
  const payload = wavePayloadOf(layer);
  if (!payload) return;
  const next = { ...payload, curve: clampCurve(amount) };
  const shift = angleResetShift(layer, payload, next);
  writeWavePayload(target, next);
  if (shift) moveBy(target, layer, shift);
}

function moveBy(target: ArchTarget, layer: ArtworkTextLayer, shift: { x: number; y: number }) {
  useArtworkEditorStore
    .getState()
    .moveLayer(target.layoutId, layer.id, layer.xCoordinate + shift.x, layer.yCoordinate + shift.y);
}

export function setArchAmount(
  target: ArchTarget,
  amount: number,
  { commit: shouldCommit }: { commit: boolean },
): void {
  if (!shouldCommit) {
    canvasGestureState.active = true;
    if (previewArchAmount(target, amount)) return;
  }
  previewedAmount = null;
  writeCurve(target, amount);
  if (shouldCommit) commitArchAmount();
}

export function commitArchAmount(): void {
  endArchPreview();
  canvasGestureState.active = false;
  commit();
}

export function isArchAmountDefault(payload: ArtworkTextWaveWarpPayload): boolean {
  return payload.curve === ARCH_DEFAULT_AMOUNT && !payload.customKnots;
}

const MESH_WARPS = new Set(['wave', 'distort', 'wrap']);

function transformModeOf(layer: ArtworkTextLayer): 'normal' | 'transform' | null {
  if (!MESH_WARPS.has(layer.warp.type)) return null;
  return (layer.warp.payload as { mode?: 'normal' | 'transform' }).mode ?? 'normal';
}

function setMode(target: ArchTarget, mode: 'normal' | 'transform'): void {
  const layer = currentLayer(target);
  const current = transformModeOf(layer);
  if (current === null || current === mode) return;
  useArtworkEditorStore.getState().updateTextWarp(target.layoutId, layer.id, {
    ...layer.warp,
    payload: { ...(layer.warp.payload as object), mode },
  } as ArtworkTextLayer['warp']);
  commit();
}

export function findTransformingText(): ArchTarget | null {
  const { selectedLayers, layoutItems } = useArtworkEditorStore.getState();
  if (selectedLayers.length !== 1) return null;
  for (const layout of layoutItems) {
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    const layer = findNodeContext(selectable, selectedLayers[0].id)?.layer;
    if (!layer) continue;
    if (!isArtworkTextLayer(layer) || transformModeOf(layer) !== 'transform') return null;
    return { layoutId: layout.id, layer };
  }
  return null;
}

export function enterEditTransform(target: ArchTarget): void {
  setMode(target, 'transform');
}

export function confirmTransform(target: ArchTarget): void {
  setMode(target, 'normal');
}

export function resetTransform(target: ArchTarget): void {
  const layer = currentLayer(target);
  if (layer.warp.type === 'distort') {
    resetDistort(target, layer, layer.warp.payload as ArtworkTextDistortWarpPayload);
    return;
  }
  const payload = wavePayloadOf(layer);
  if (!payload) return;
  const reset: ArtworkTextWaveWarpPayload = {
    ...payload,
    curve: ARCH_DEFAULT_AMOUNT,
    customKnots: undefined,
  };
  // Knot edits refit the frame to the warped ink, so the stored width no longer spans the
  // text; the default path is rebuilt at the text's own width, as when it was inserted.
  const lineWidth = naturalLineWidth(layer.id);
  const width = lineWidth ? Math.max(1, Math.round(lineWidth)) : layer.width;
  const offset = resetOffset(layer, payload, reset, width);
  const store = useArtworkEditorStore.getState();
  if (width !== layer.width) store.updateTextBounds(target.layoutId, layer.id, { width });
  writeWavePayload(target, reset);
  if (offset) moveBy(target, layer, toLayerShift(layer, offset));
  commit();
}

function naturalLineWidth(layerId: string): number | null {
  const geometry = textBaseGeometryCache.get(layerId);
  if (!geometry) return null;
  const width = Math.max(
    0,
    ...geometry.lineRanges.map(
      (line) => (line as { advanceWidth?: number }).advanceWidth ?? line.width,
    ),
  );
  return width > 0 ? width : null;
}

function naturalInkSize(layerId: string): { width: number; height: number } | null {
  const geometry = textBaseGeometryCache.get(layerId);
  const ink = geometry ? inkBox(geometry.glyphs) : null;
  return ink && ink.width > 0 && ink.height > 0 ? ink : null;
}

// Kittl rebuilds a distorted box at the text's own ink size (as inserted), centred where the
// edited box was; the core reset alone keeps the stretched box.
function resetDistort(
  target: ArchTarget,
  layer: ArtworkTextLayer,
  distort: ArtworkTextDistortWarpPayload,
): void {
  const store = useArtworkEditorStore.getState();
  const mode = distort.mode ?? 'normal';
  const ink = naturalInkSize(layer.id);
  if (!ink) {
    store.updateTextWarp(target.layoutId, layer.id, {
      type: 'distort',
      payload: { ...resetDistortPoints(distort), mode },
    });
    commit();
    return;
  }
  const width = Math.max(1, Math.round(ink.width));
  const height = Math.max(1, Math.round(ink.height));
  const from = distortBoxCentre(distort);
  store.updateTextBounds(target.layoutId, layer.id, { width, height });
  store.updateTextWarp(target.layoutId, layer.id, {
    type: 'distort',
    payload: { ...defaultDistortPoints(width, height), mode },
  });
  moveBy(target, layer, toLayerShift(layer, { x: from.x - width / 2, y: from.y }));
  commit();
}

function distortBoxCentre(distort: ArtworkTextDistortWarpPayload): { x: number; y: number } {
  const points = [
    distort.topLeft,
    distort.topRight,
    distort.bottomLeft,
    distort.bottomRight,
    distort.topMid.point,
    distort.bottomMid.point,
    ...(distort.extraKnots ?? []).map((knot) => knot.point),
  ];
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

function pathCentre(
  payload: ArtworkTextWaveWarpPayload,
  width: number,
  fontSize: number,
): { x: number; y: number } {
  const knots = resolveWaveDisplayKnots({ ...payload, heightScale: 1 }, width, fontSize);
  const start = knots[0].point;
  const end = knots[knots.length - 1].point;
  return { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
}

// An edited Angle keeps its line's centre (Kittl); any other path only keeps its horizontal
// centre when the width changes, so it doesn't slide sideways.
function resetOffset(
  layer: ArtworkTextLayer,
  before: ArtworkTextWaveWarpPayload,
  after: ArtworkTextWaveWarpPayload,
  afterWidth: number,
): { x: number; y: number } | null {
  const keepsLineCentre = before.preset === 'angle' && Boolean(before.customKnots);
  if (!keepsLineCentre && afterWidth === layer.width) return null;
  const from = pathCentre(before, layer.width, layer.font.size);
  const to = pathCentre(after, afterWidth, layer.font.size);
  const offset = { x: from.x - to.x, y: keepsLineCentre ? from.y - to.y : 0 };
  return Math.abs(offset.x) < 0.01 && Math.abs(offset.y) < 0.01 ? null : offset;
}

// Kittl keeps an Angle line's centre still when its curve changes or resets. A knot sits at
// the layer origin plus its own offset whatever the warped ink does, so moving the layer by
// the centre delta keeps it put.
function angleCentreOffset(
  layer: ArtworkTextLayer,
  before: ArtworkTextWaveWarpPayload,
  after: ArtworkTextWaveWarpPayload,
): { x: number; y: number } | null {
  if (before.preset !== 'angle' || !before.customKnots) return null;
  const centre = (payload: ArtworkTextWaveWarpPayload) => {
    const knots = resolveWaveDisplayKnots(
      { ...payload, heightScale: 1 },
      layer.width,
      layer.font.size,
    );
    const start = knots[0].point;
    const end = knots[knots.length - 1].point;
    return { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  };
  const from = centre(before);
  const to = centre(after);
  const offset = { x: from.x - to.x, y: from.y - to.y };
  return Math.abs(offset.x) < 0.01 && Math.abs(offset.y) < 0.01 ? null : offset;
}

function angleResetShift(
  layer: ArtworkTextLayer,
  before: ArtworkTextWaveWarpPayload,
  after: ArtworkTextWaveWarpPayload,
): { x: number; y: number } | null {
  const offset = angleCentreOffset(layer, before, after);
  return offset ? toLayerShift(layer, offset) : null;
}

// A knot-space offset as a layer move, through the layer's flip and rotation.
function toLayerShift(
  layer: ArtworkTextLayer,
  offset: { x: number; y: number },
): { x: number; y: number } {
  const dx = offset.x * (layer.transform.flipX ? -1 : 1);
  const dy = offset.y * (layer.transform.flipY ? -1 : 1);
  const angle = ((layer.rotation ?? 0) * Math.PI) / 180;
  return {
    x: dx * Math.cos(angle) - dy * Math.sin(angle),
    y: dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}
