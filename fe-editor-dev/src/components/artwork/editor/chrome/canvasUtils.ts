import type { CSSProperties } from 'react';
import type { KonvaEventObject, Node as KonvaNode } from 'konva/lib/Node';
import type { Stage } from 'konva/lib/Stage';

export function handleCursor(cursor: string) {
  return (e: KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (stage) stage.container().style.cursor = cursor;
  };
}

export function resetStageCursor(stage: Stage | null | undefined) {
  if (stage) stage.container().style.cursor = '';
}

export function handleCursorReset(e: KonvaEventObject<MouseEvent>) {
  resetStageCursor(e.target.getStage());
}

/** `dragBoundFunc` that pins a node in place (its handles drive state, not the node's own xy). */
export function pinNode(this: KonvaNode) {
  return this.getAbsolutePosition();
}

export function lerpScalar(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function scaleHandleCanvas(baseScreen: number, zoom: number): number {
  return baseScreen / Math.max(zoom, 0.0001);
}

export function scaleWarpKnotCanvas(
  baseScreen: number,
  zoom: number,
  floorScreen = baseScreen,
  ceilScreen = baseScreen * 4,
): number {
  const z = Math.max(zoom, 0.0001);
  const screen = Math.min(Math.max(baseScreen * z, floorScreen), ceilScreen);
  return screen / z;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function nonScaleStyle(zoom: number): CSSProperties {
  const inv = zoom > 0 ? 1 / zoom : 1;
  return { transform: `scale(${inv})`, transformOrigin: '0 0' };
}

export function nonScaleFillStyle(zoom: number): CSSProperties {
  const percent = `${Math.max(zoom, 0) * 100}%`;
  return { ...nonScaleStyle(zoom), width: percent, height: percent };
}
